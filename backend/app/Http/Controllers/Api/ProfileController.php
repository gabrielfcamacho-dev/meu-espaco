<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Str;

class ProfileController extends Controller
{
    public function __invoke(): JsonResponse
    {
        $name = trim((string) config('dashboard.user_name'));
        $parts = preg_split('/\s+/', $name, flags: PREG_SPLIT_NO_EMPTY) ?: [];
        $initials = collect([reset($parts), count($parts) > 1 ? end($parts) : null])
            ->filter()
            ->map(fn (string $part) => Str::upper(mb_substr($part, 0, 1)))
            ->implode('');

        return response()->json(['data' => [
            'name' => $name,
            'first_name' => $parts[0] ?? '',
            'initials' => $initials,
            'today' => today()->toDateString(),
            'timezone' => config('app.timezone'),
        ]]);
    }
}
