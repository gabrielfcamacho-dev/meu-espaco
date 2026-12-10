<?php

namespace App\Http\Resources;

use App\Models\NewsSummary;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** @mixin NewsSummary */
class NewsSummaryResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'title' => $this->title,
            'summary' => $this->summary,
            'category' => $this->category,
            'source' => $this->source,
            'reading_minutes' => $this->reading_minutes,
            'published_at' => $this->published_at->toDateString(),
            'url' => $this->url,
        ];
    }
}
