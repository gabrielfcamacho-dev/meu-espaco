<?php

namespace App\Http\Resources;

use App\Models\AgendaEvent;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** @mixin AgendaEvent */
class AgendaEventResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'title' => $this->title,
            'starts_at' => $this->starts_at->toIso8601String(),
            'ends_at' => $this->ends_at->toIso8601String(),
            'location' => $this->location,
            'category' => $this->category,
            'attendee_initials' => $this->attendee_initials ?? [],
            'project' => new ProjectResource($this->whenLoaded('project')),
        ];
    }
}
