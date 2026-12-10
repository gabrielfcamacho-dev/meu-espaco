<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Resources\NewsSummaryResource;
use App\Models\NewsSummary;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;

class NewsController extends Controller
{
    /**
     * Resumos publicados em ?date (Y-m-d; padrão: ontem). ?limit opcional.
     */
    public function index(Request $request): AnonymousResourceCollection
    {
        $validated = $request->validate([
            'date' => ['nullable', 'date_format:Y-m-d'],
            'limit' => ['nullable', 'integer', 'min:1', 'max:100'],
        ]);

        $news = NewsSummary::query()
            ->whereDate('published_at', $validated['date'] ?? today()->subDay()->toDateString())
            ->orderByDesc('published_at')
            ->orderByDesc('id')
            ->when(isset($validated['limit']), fn ($query) => $query->limit((int) $validated['limit']))
            ->get();

        return NewsSummaryResource::collection($news);
    }
}
