<?php

namespace App\Http\Controllers;

use App\Models\Tag;
use App\Support\ActivityLogger;
use App\Support\CatalogCache;
use Illuminate\Http\Request;
use Illuminate\Support\Str;

class AdminTagController extends Controller
{
    public function store(Request $request)
    {
        $validated = $request->validate([
            'name' => ['required', 'string', 'max:255', 'unique:tags,name']
        ]);

        $tag = Tag::create([
            'name' => $validated['name'],
            'slug' => Str::slug($validated['name']),
        ]);
        CatalogCache::bump();
        ActivityLogger::record(
            $request->user(),
            'taxonomy',
            'tag.created',
            "Menambahkan tag: {$tag->name}",
            null,
            null,
            'Tag',
            $tag->id
        );

        return redirect()->back()->with('success', 'Tag berhasil ditambahkan!');
    }

    public function destroy(Request $request, int $id)
    {
        $tag = Tag::findOrFail($id);
        $name = $tag->name;
        $tag->delete();
        CatalogCache::bump();
        ActivityLogger::record(
            $request->user(),
            'taxonomy',
            'tag.deleted',
            "Menghapus tag: {$name}",
            null,
            null,
            'Tag',
            $id
        );

        return redirect()->back()->with('success', 'Tag berhasil dihapus!');
    }
}
