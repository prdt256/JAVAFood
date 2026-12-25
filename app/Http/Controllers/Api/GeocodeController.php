<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Http;

class GeocodeController extends Controller
{
    /**
     * Forward Geocoding via Nominatim
     *
     * Returns coordinates based on a query string address.
     * Uses OpenStreetMap's Nominatim API.
     *
     * @queryParam q required string The address search query. Example: Nakula
     */
    public function search(Request $request)
    {
        $request->validate([
            'q' => ['required', 'string', 'min:3'],
        ]);

        $address = strtolower(trim($request->q));
        $cacheKey = 'geocode_' . md5($address);

        $data = Cache::remember($cacheKey, now()->addDay(), function () use ($address) {
            $response = Http::timeout(8)->withHeaders([
                'User-Agent' => 'JAVAFoodExplorer/1.0 (contact@javafood.id)',
                'Accept-Language' => 'id,en;q=0.8',
            ])->get('https://nominatim.openstreetmap.org/search', [
                'q' => $address,
                'format' => 'json',
                'addressdetails' => 1,
                'countrycodes' => 'id',
                'limit' => 1,
            ]);

            if ($response->successful() && is_array($response->json()) && count($response->json()) > 0) {
                $result = $response->json()[0];
                $addrParts = is_array($result['address'] ?? null) ? $result['address'] : [];

                return [
                    'latitude' => (float) $result['lat'],
                    'longitude' => (float) $result['lon'],
                    'display_name' => $result['display_name'] ?? '',
                    'short_address' => $this->formatShortAddress($addrParts, $result['display_name'] ?? ''),
                    'region_hints' => $this->extractRegionHints($addrParts),
                ];
            }

            return null;
        });

        if (! $data) {
            return response()->json([
                'success' => false,
                'message' => 'Alamat tidak ditemukan atau API bermasalah',
            ], 404);
        }

        return response()->json([
            'success' => true,
            'data' => $data,
        ]);
    }

    /**
     * Reverse Geocoding via Nominatim
     *
     * Returns an address based on latitude and longitude coordinates.
     * Uses OpenStreetMap's Nominatim API.
     *
     * @queryParam lat required numeric The latitude coordinate. Example: -6.9932
     * @queryParam lng required numeric The longitude coordinate. Example: 110.4203
     */
    public function reverse(Request $request)
    {
        $request->validate([
            'lat' => ['required', 'numeric', 'between:-90,90'],
            'lng' => ['required', 'numeric', 'between:-180,180'],
        ]);

        // Round to 4 decimals (~11m) to maximize cache hits and stay gentle on Nominatim rate limits
        $roundedLat = number_format((float) $request->lat, 4, '.', '');
        $roundedLng = number_format((float) $request->lng, 4, '.', '');
        $cacheKey = 'reverse_geocode_v2_' . md5($roundedLat . '_' . $roundedLng);

        $data = Cache::remember($cacheKey, now()->addDay(), function () use ($roundedLat, $roundedLng) {
            $response = Http::timeout(8)->withHeaders([
                'User-Agent' => 'JAVAFoodExplorer/1.0 (contact@javafood.id)',
                'Accept-Language' => 'id,en;q=0.8',
            ])->get('https://nominatim.openstreetmap.org/reverse', [
                'lat' => $roundedLat,
                'lon' => $roundedLng,
                'format' => 'json',
                'addressdetails' => 1,
                'zoom' => 18,
            ]);

            if ($response->successful() && is_array($response->json())) {
                $payload = $response->json();
                $displayName = (string) ($payload['display_name'] ?? '');
                $addrParts = is_array($payload['address'] ?? null) ? $payload['address'] : [];

                return [
                    'address' => $displayName,
                    'short_address' => $this->formatShortAddress($addrParts, $displayName),
                    'region_hints' => $this->extractRegionHints($addrParts),
                    'raw' => $payload,
                ];
            }

            return null;
        });

        if ($data) {
            return response()->json([
                'success' => true,
                'data' => $data,
            ]);
        }

        return response()->json(['success' => false, 'message' => 'Geocoding failed'], 500);
    }

    /**
     * Format clean Indonesian street-level address from Nominatim address components.
     */
    private function formatShortAddress(array $addr, string $fallback): string
    {
        $road = $addr['road'] ?? $addr['pedestrian'] ?? $addr['footway'] ?? $addr['neighbourhood'] ?? null;
        $houseNumber = $addr['house_number'] ?? null;
        if ($road && $houseNumber) {
            $road = "{$road} No. {$houseNumber}";
        }

        $village = $addr['village'] ?? $addr['suburb'] ?? $addr['hamlet'] ?? null;
        $district = $addr['city_district'] ?? $addr['subdistrict'] ?? $addr['municipality'] ?? null;
        $city = $addr['city'] ?? $addr['county'] ?? $addr['town'] ?? $addr['regency'] ?? null;

        $segments = [];
        foreach ([$road, $village, $district, $city] as $part) {
            if (! is_string($part)) {
                continue;
            }
            $trimmed = trim($part);
            if ($trimmed !== '' && ! in_array($trimmed, $segments, true)) {
                $segments[] = $trimmed;
            }
        }

        if (! empty($segments)) {
            return implode(', ', $segments);
        }

        // Fallback: take first 3 comma-separated parts of display_name
        $fallbackParts = array_map('trim', explode(',', $fallback));
        return implode(', ', array_slice(array_filter($fallbackParts), 0, 3));
    }

    /**
     * Return ordered region hints so the frontend can auto-select Wilayah/Daerah dropdown.
     */
    private function extractRegionHints(array $addr): array
    {
        $candidates = [
            $addr['city'] ?? null,
            $addr['county'] ?? null,
            $addr['regency'] ?? null,
            $addr['town'] ?? null,
            $addr['municipality'] ?? null,
            $addr['state_district'] ?? null,
            $addr['city_district'] ?? null,
            $addr['state'] ?? null,
        ];

        $hints = [];
        foreach ($candidates as $item) {
            if (is_string($item) && trim($item) !== '' && ! in_array(trim($item), $hints, true)) {
                $hints[] = trim($item);
            }
        }

        return $hints;
    }
}
