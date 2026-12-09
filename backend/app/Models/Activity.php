<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Str;

class Activity extends Model
{
    protected $fillable = ['user_id', 'type', 'action', 'description', 'read_at'];

    protected $casts = [
        'read_at' => 'datetime',
    ];

    public function user()
    {
        return $this->belongsTo(User::class);
    }

    public static function log(int $userId, string $type, string $action, string $description): self
    {
        return static::create([
            'user_id' => $userId,
            'type' => $type,
            'action' => $action,
            'description' => Str::limit($description, 250),
        ]);
    }
}
