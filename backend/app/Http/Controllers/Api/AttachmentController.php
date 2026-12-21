<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Attachment;
use App\Models\Project;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Laravel\Sanctum\PersonalAccessToken;
use Symfony\Component\HttpKernel\Exception\HttpException;
use Throwable;

class AttachmentController extends Controller
{
    /** MIME types detected from the file contents that may be stored. */
    private const ALLOWED_MIMES = [
        'image/jpeg', 'image/png', 'image/gif', 'image/webp',
        'application/pdf',
        'application/msword',
        'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
        'application/vnd.ms-excel',
        'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        'application/vnd.ms-powerpoint',
        'application/vnd.openxmlformats-officedocument.presentationml.presentation',
        'text/plain', 'text/csv',
        'application/zip', 'application/x-zip-compressed',
        'application/x-rar-compressed', 'application/vnd.rar',
        'application/x-7z-compressed', 'application/gzip',
        // Some Office and archive files are detected as a generic binary.
        'application/octet-stream',
    ];

    private const ALLOWED_EXTENSIONS = 'jpg,jpeg,png,gif,webp,pdf,doc,docx,xls,xlsx,ppt,pptx,txt,csv,zip,rar,7z,gz';

    public function index(Project $project)
    {
        $this->authorize('view', $project);

        return response()->json(
            $project->attachments()->latest()->latest('id')->get()->map(fn ($a) => $this->present($a))
        );
    }

    public function upload(Request $request, Project $project)
    {
        $this->authorize('update', $project);

        $request->validate([
            'file' => ['required', 'file', 'max:10240', 'mimes:'.self::ALLOWED_EXTENSIONS, 'extensions:'.self::ALLOWED_EXTENSIONS],
        ]);

        $file = $request->file('file');
        $mime = $file->getMimeType();

        if (! in_array($mime, self::ALLOWED_MIMES, true)) {
            return response()->json([
                'message' => 'File type not allowed.',
                'errors' => ['file' => ['File type not allowed.']],
            ], 422);
        }

        $extension = strtolower($file->getClientOriginalExtension());
        try {
            $path = $file->storeAs(
                'attachments/'.$project->id,
                Str::random(40).'.'.$extension,
                $this->disk()
            );
        } catch (Throwable $e) {
            report($e);
            $path = false;
        }

        // No row for a file that never reached storage.
        if (! $path) {
            return response()->json(['message' => 'The file could not be saved. Please try again in a minute.'], 503);
        }

        $attachment = $project->attachments()->create([
            'user_id' => $request->user()->id,
            'original_name' => Str::limit(basename($file->getClientOriginalName()), 250, ''),
            'path' => $path,
            'mime_type' => $mime,
            'size' => $file->getSize(),
        ]);

        return response()->json($this->present($attachment), 201);
    }

    /**
     * Download a file. This route sits outside the auth middleware so the
     * public share page can use it with its token; owners send their Bearer token.
     */
    public function download(Request $request, Attachment $attachment)
    {
        $user = $this->userFromToken($request);
        $project = $attachment->attachable;

        $isOwner = $user && $project instanceof Project && (int) $project->user_id === (int) $user->id;
        // File ids are easy to guess, so a shared file also needs its share link's token.
        $isPublic = $project instanceof Project
            && $project->is_public
            && $project->share_token
            && hash_equals($project->share_token, (string) $request->string('share'));

        if (! $isOwner && ! $isPublic) {
            abort(403, 'Unauthorized.');
        }

        $disk = Storage::disk($this->disk());

        try {
            if (! $disk->exists($attachment->path)) {
                abort(404, 'File not found.');
            }

            return $disk->download($attachment->path, $attachment->original_name, [
                'X-Content-Type-Options' => 'nosniff',
            ]);
        } catch (HttpException $e) {
            throw $e;
        } catch (Throwable $e) {
            report($e);

            return response()->json(['message' => 'The file storage is not reachable right now. Please try again in a minute.'], 503);
        }
    }

    public function destroy(Request $request, Attachment $attachment)
    {
        $project = $attachment->attachable;

        if (! $project instanceof Project) {
            abort(404);
        }

        $this->authorize('update', $project);

        Storage::disk($this->disk())->delete($attachment->path);
        $attachment->delete();

        return response()->json(['message' => 'Attachment deleted.']);
    }

    private function present(Attachment $a): array
    {
        return [
            'id' => $a->id,
            'name' => $a->original_name,
            'size' => $a->size,
            'mime_type' => $a->mime_type,
            'created_at' => $a->created_at,
            'url' => url("/api/attachments/{$a->id}/download"),
        ];
    }

    private function disk(): string
    {
        return config('filesystems.attachments_disk');
    }

    private function userFromToken(Request $request)
    {
        $token = $request->bearerToken();
        $accessToken = $token ? PersonalAccessToken::findToken($token) : null;

        if (! $accessToken) {
            return null;
        }

        $expiration = config('sanctum.expiration');
        if ($expiration && $accessToken->created_at->lte(now()->subMinutes($expiration))) {
            return null;
        }

        return $accessToken->tokenable;
    }
}
