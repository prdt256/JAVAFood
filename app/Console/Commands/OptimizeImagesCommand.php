<?php

namespace App\Console\Commands;

use Illuminate\Console\Command;
use RecursiveDirectoryIterator;
use RecursiveIteratorIterator;
use SplFileInfo;

class OptimizeImagesCommand extends Command
{
    protected $signature = 'javafood:optimize-images
                            {--dir=public/images : Target directory relative to project root}
                            {--max-width=960 : Maximum width in pixels before proportional downscaling}
                            {--quality=80 : Compression quality (1-100)}
                            {--min-kb=90 : Only process files larger than this size in KB}
                            {--dry-run : Report potential savings without modifying files}';

    protected $description = 'Resize and compress oversized culinary images in-place safely without breaking URLs';

    public function handle(): int
    {
        if (!extension_loaded('gd')) {
            $this->error('PHP GD extension is required to optimize images.');

            return self::FAILURE;
        }

        $targetDir = base_path((string) $this->option('dir'));
        if (!is_dir($targetDir)) {
            $this->error("Directory not found: {$targetDir}");

            return self::FAILURE;
        }

        $maxWidth = max(320, (int) $this->option('max-width'));
        $quality = max(40, min(95, (int) $this->option('quality')));
        $minBytes = max(10, (int) $this->option('min-kb')) * 1024;
        $dryRun = (bool) $this->option('dry-run');

        $iterator = new RecursiveIteratorIterator(
            new RecursiveDirectoryIterator($targetDir, RecursiveDirectoryIterator::SKIP_DOTS)
        );

        $scanned = 0;
        $optimized = 0;
        $bytesSaved = 0;

        /** @var SplFileInfo $file */
        foreach ($iterator as $file) {
            if (!$file->isFile()) {
                continue;
            }

            $ext = strtolower($file->getExtension());
            if (!in_array($ext, ['jpg', 'jpeg', 'png', 'webp'], true)) {
                continue;
            }

            $scanned++;
            $origSize = $file->getSize();
            if ($origSize < $minBytes) {
                continue;
            }

            $path = $file->getPathname();
            $info = @getimagesize($path);
            if (!$info) {
                continue;
            }

            [$width, $height, $type] = $info;
            $src = match ($type) {
                IMAGETYPE_JPEG => @imagecreatefromjpeg($path),
                IMAGETYPE_PNG => @imagecreatefrompng($path),
                IMAGETYPE_WEBP => function_exists('imagecreatefromwebp') ? @imagecreatefromwebp($path) : false,
                default => false,
            };

            if (!$src) {
                continue;
            }

            $newWidth = $width;
            $newHeight = $height;
            if ($width > $maxWidth) {
                $newWidth = $maxWidth;
                $newHeight = max(1, (int) round(($height * $maxWidth) / $width));
            }

            $canvas = imagecreatetruecolor($newWidth, $newHeight);
            if ($type === IMAGETYPE_PNG || $type === IMAGETYPE_WEBP) {
                imagealphablending($canvas, false);
                imagesavealpha($canvas, true);
            }

            imagecopyresampled($canvas, $src, 0, 0, 0, 0, $newWidth, $newHeight, $width, $height);

            ob_start();
            if ($type === IMAGETYPE_JPEG) {
                imageinterlace($canvas, true);
                imagejpeg($canvas, null, $quality);
            } elseif ($type === IMAGETYPE_WEBP && function_exists('imagewebp')) {
                imagewebp($canvas, null, $quality);
            } elseif ($type === IMAGETYPE_PNG) {
                imagepng($canvas, null, 8);
            }
            $encoded = ob_get_clean();

            imagedestroy($src);
            imagedestroy($canvas);

            if ($encoded === false || strlen($encoded) === 0) {
                continue;
            }

            $newSize = strlen($encoded);
            // Only keep compressed output when it saves at least 8%
            if ($newSize < ($origSize * 0.92)) {
                $bytesSaved += ($origSize - $newSize);
                $optimized++;

                if (!$dryRun) {
                    file_put_contents($path, $encoded);
                }
            }
        }

        $savedMb = round($bytesSaved / (1024 * 1024), 2);
        $modeLabel = $dryRun ? '[DRY-RUN] ' : '';
        $this->info("{$modeLabel}Scanned {$scanned} images, optimized {$optimized} oversized files, saved {$savedMb} MB.");

        return self::SUCCESS;
    }
}

