<?php

namespace App\Http\Controllers;

use App\Models\Category;
use App\Support\ActivityLogger;
use App\Support\CatalogCache;
use Illuminate\Http\Request;

class AdminCategoryController extends Controller
{
    public function store(Request $request)
    {
        $validated = $request->validate([
            'name' => ['required', 'string', 'max:255', 'unique:categories,name']
        ]);

        $category = Category::create($validated);
        CatalogCache::bump();
        ActivityLogger::record(
            $request->user(),
            'taxonomy',
            'category.created',
            "Menambahkan kategori: {$category->name}",
            null,
            null,
            'Category',
            $category->id
        );

        return redirect()->back()->with('success', 'Kategori berhasil ditambahkan!');
    }

    public function update(Request $request, int $id)
    {
        $category = Category::findOrFail($id);
        $oldName = $category->name;
        $validated = $request->validate([
            'name' => ['required', 'string', 'max:255', 'unique:categories,name,' . $category->id]
        ]);

        $category->update($validated);
        CatalogCache::bump();
        ActivityLogger::record(
            $request->user(),
            'taxonomy',
            'category.updated',
            "Mengubah kategori: {$oldName} → {$category->name}",
            null,
            null,
            'Category',
            $category->id
        );

        return redirect()->back()->with('success', 'Kategori berhasil diperbarui!');
    }

    public function destroy(Request $request, int $id)
    {
        $category = Category::findOrFail($id);
        $name = $category->name;
        $category->delete();
        CatalogCache::bump();
        ActivityLogger::record(
            $request->user(),
            'taxonomy',
            'category.deleted',
            "Menghapus kategori: {$name}",
            null,
            null,
            'Category',
            $id
        );

        return redirect()->back()->with('success', 'Kategori berhasil dihapus!');
    }
}
