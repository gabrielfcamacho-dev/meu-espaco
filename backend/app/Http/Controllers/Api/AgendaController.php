<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Resources\AgendaEventResource;
use App\Models\AgendaEvent;
use Carbon\CarbonImmutable;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;

class AgendaController extends Controller
{
    /**
     * Compromissos entre ?from e ?to (datas Y-m-d, inclusive).
     * Sem parâmetros: de hoje até daqui a 7 dias.
     */
    public function index(Request $request): AnonymousResourceCollection
    {
        $validated = $request->validate([
            'from' => ['nullable', 'date_format:Y-m-d'],
            'to' => ['nullable', 'date_format:Y-m-d', 'after_or_equal:from'],
        ]);

        $from = isset($validated['from']) ? CarbonImmutable::parse($validated['from']) : CarbonImmutable::today();
        $to = isset($validated['to']) ? CarbonImmutable::parse($validated['to']) : $from->addDays(7);

        $events = AgendaEvent::query()
            ->with('project')
            ->whereBetween('starts_at', [$from->startOfDay(), $to->endOfDay()])
            ->orderBy('starts_at')
            ->get();

        return AgendaEventResource::collection($events);
    }
}
