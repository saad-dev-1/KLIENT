<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Activity;
use Illuminate\Http\Request;

class NotificationController extends Controller
{
    public function index(Request $request)
    {
        $userId = $request->user()->id;

        $notifications = Activity::where('user_id', $userId)
            ->latest()->latest('id')
            ->take(15)
            ->get()
            ->map(fn ($activity) => [
                'id' => $activity->id,
                'description' => $activity->description,
                'type' => $activity->type,
                'action' => $activity->action,
                'time_ago' => $activity->created_at->diffForHumans(),
                'is_unread' => is_null($activity->read_at),
            ]);

        return response()->json([
            'notifications' => $notifications,
            'unread_count' => Activity::where('user_id', $userId)->whereNull('read_at')->count(),
        ]);
    }

    public function markAsRead(Request $request)
    {
        Activity::where('user_id', $request->user()->id)
            ->whereNull('read_at')
            ->update(['read_at' => now()]);

        return response()->json(['message' => 'Notifications marked as read.']);
    }
}
