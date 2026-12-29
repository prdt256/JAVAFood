<?php

namespace Database\Seeders;

use App\Models\Category;
use App\Models\CulinarySpot;
use App\Models\Tag;
use App\Models\User;
use App\Support\CatalogCache;
use Illuminate\Database\Seeder;
use Illuminate\Support\Str;

/**
 * Idempotent expansion seeder adding 52 authentic culinary spots across Kota Semarang
 * (bringing total Kota Semarang spots from 5 to 57).
 *
 * Safe to run on live/production databases: uses updateOrCreate by spot name and never
 * truncates users, transactions, reviews, or existing merchant spots.
 *
 * Usage on production:
 *   php artisan db:seed --class=SemarangExpansionSeeder
 */
class SemarangExpansionSeeder extends Seeder
{
    public function run(): void
    {
        $merchant = User::firstOrCreate(
            ['email' => 'admin_legendaris@javafood.com'],
            [
                'name' => 'Admin Kuliner Jawa Legendaris',
                'password' => bcrypt('password'),
                'role' => 'merchant',
                'subscription_tier' => 'sultan',
            ]
        );

        $spots = $this->semarangSpots();

        $catMap = [];
        $tagMap = [];

        foreach ($spots as $idx => $s) {
            if (! isset($catMap[$s['cat']])) {
                $catMap[$s['cat']] = Category::firstOrCreate(['name' => $s['cat']])->id;
            }

            foreach ($s['tags'] as $tagName) {
                if (! isset($tagMap[$tagName])) {
                    $tagMap[$tagName] = Tag::firstOrCreate(
                        ['slug' => Str::slug($tagName)],
                        ['name' => $tagName]
                    )->id;
                }
            }

            $basePrice = (int) $s['price'];
            $gallery = $s['gallery'];
            $menu = $s['menu'] ?? [
                [
                    'name' => $s['signature'] ?? ('Menu Andalan ' . $s['name']),
                    'price' => $basePrice,
                    'original_price' => (int) round($basePrice * 1.15),
                    'badge' => 'Favorit Semarang',
                    'desc' => 'Racikan khas Semarang dengan bumbu rempah pilihan dan porsi pas.',
                    'image' => $gallery[0] ?? '/images/food/nasi.webp',
                ],
                [
                    'name' => 'Paket Komplit + Minum',
                    'price' => (int) round($basePrice * 1.35),
                    'original_price' => (int) round($basePrice * 1.55),
                    'badge' => 'Porsi Puas',
                    'desc' => 'Hidangan utama lengkap dengan lauk pendamping dan es teh / jeruk hangat.',
                    'image' => $gallery[1] ?? $gallery[0] ?? '/images/food/nasi.webp',
                ],
                [
                    'name' => 'Paket Rombongan Keluarga (4 Porsi)',
                    'price' => $basePrice * 4,
                    'original_price' => (int) round($basePrice * 4.4),
                    'badge' => 'Hemat Keluarga',
                    'desc' => 'Cocok untuk makan bersama atau dibawa pulang sebagai buah tangan khas Semarang.',
                    'image' => $gallery[0] ?? '/images/food/nasi.webp',
                ],
            ];

            $social = [
                'whatsapp' => '628122900' . str_pad((string) (2001 + $idx), 4, '0', STR_PAD_LEFT),
                'instagram' => Str::slug($s['name'], '_'),
            ];

            $spot = CulinarySpot::updateOrCreate(
                ['name' => $s['name']],
                [
                    'category_id' => $catMap[$s['cat']],
                    'owner_id' => $merchant->id,
                    'description' => $s['desc'],
                    'address' => $s['address'],
                    'latitude' => $s['lat'],
                    'longitude' => $s['lng'],
                    'price' => $basePrice,
                    'opening_hours' => $s['hours'] ?? '08:00 - 21:00',
                    'contact_phone' => $social['whatsapp'],
                    'is_promoted' => (bool) ($s['is_promoted'] ?? false),
                    'status' => 'approved',
                    'menu_items' => $menu,
                    'social_links' => $social,
                    'gallery_urls' => $gallery,
                ]
            );

            $tagIds = array_values(array_filter(array_map(fn ($tn) => $tagMap[$tn] ?? null, $s['tags'])));
            if (! empty($tagIds)) {
                $spot->tags()->sync($tagIds);
            }
        }

        CatalogCache::bump();

        if ($this->command) {
            $this->command->info('SemarangExpansionSeeder: berhasil menyinkronkan ' . count($spots) . ' tempat kuliner Kota Semarang.');
        }
    }

    /**
     * 45 curated Semarang culinary spots across all districts of Kota Semarang.
     */
    private function semarangSpots(): array
    {
        return [
            [
                'cat' => 'Jajanan Tradisional',
                'name' => 'Lekker Paimo Semarang',
                'signature' => 'Lekker Spesial Telur Sosis Mozzarella',
                'desc' => 'Jajanan lekker legendaris di depan SMA Kolese Loyola sejak 1978. Renyah tipis dengan pilihan isian manis hingga gurih seperti telur, sosis, tuna, jagung, dan keju leleh.',
                'address' => 'Jl. Karanganyar No. 37, Brumbungan, Semarang Tengah, Kota Semarang',
                'lat' => -6.981420, 'lng' => 110.422760, 'price' => 15000, 'hours' => '09:30 - 17:00',
                'is_promoted' => true,
                'tags' => ['Kota Semarang', 'Legendaris', 'Street Food', 'Murah Meriah', 'Halal'],
                'gallery' => ['/images/merchants/LEKKER_PAIMO/unnamed.webp', '/images/merchants/LEKKER_PAIMO/unnamed (1).webp'],
            ],
            [
                'cat' => 'Nasi & Lauk',
                'name' => 'Nasi Gandul Pak Memet Semarang',
                'signature' => 'Nasi Gandul Daging Sapi & Paru',
                'desc' => 'Nasi gandul khas Pati yang melegenda di kawasan Dr. Cipto Semarang. Disajikan di atas daun pisang dengan siraman kuah santan kecap gurih manis dan aneka lauk jeroan empuk.',
                'address' => 'Jl. Dokter Cipto No. 12, Bugangan, Semarang Timur, Kota Semarang',
                'lat' => -6.981920, 'lng' => 110.433210, 'price' => 25000, 'hours' => '16:30 - 21:30',
                'is_promoted' => true,
                'tags' => ['Kota Semarang', 'Legendaris', 'Buka Malam', 'Kuah Rempah', 'Halal'],
                'gallery' => ['/images/merchants/NASI_GANDUL_PAK_MEMET/unnamed.webp', '/images/merchants/NASI_GANDUL_PAK_MEMET/unnamed (1).webp'],
            ],
            [
                'cat' => 'Nasi & Lauk',
                'name' => 'Nasi Ayam Bu Wido Semarang',
                'signature' => 'Nasi Ayam Komplit Sate Telur Puyuh',
                'desc' => 'Nasi liwet gurih khas Semarang dengan suwiran ayam opor, sayur labu siam pedas manis, krecek, dan kuah opor kuning harum. Selalu ramai dari sore hingga malam di kawasan Melati Selatan.',
                'address' => 'Jl. Melati Selatan, Brumbungan, Semarang Tengah, Kota Semarang',
                'lat' => -6.982510, 'lng' => 110.425640, 'price' => 20000, 'hours' => '15:30 - 22:30',
                'tags' => ['Kota Semarang', 'Legendaris', 'Buka Malam', 'Halal'],
                'gallery' => ['/images/spots/spot_293_nasi_ayam_bu_wido_semarang_1.webp', '/images/spots/spot_293_nasi_ayam_bu_wido_semarang_2.webp'],
            ],
            [
                'cat' => 'Nasi & Lauk',
                'name' => 'Nasi Goreng Babat Pak Karmin Mberok',
                'signature' => 'Nasi Goreng Babat Gongso Spesial',
                'desc' => 'Nasi goreng babat legendaris sejak 1971 di dekat Jembatan Mberok Kota Lama. Babat sapi direbus berjam-jam hingga empuk tanpa bau, dimasak dengan bumbu kecap pedas manis berasap wajan.',
                'address' => 'Jl. Pemuda No. 2, Dadapsari, Semarang Utara, Kota Semarang',
                'lat' => -6.968740, 'lng' => 110.425490, 'price' => 28000, 'hours' => '08:00 - 22:30',
                'is_promoted' => true,
                'tags' => ['Kota Semarang', 'Legendaris', 'Buka Malam', 'Pedas Nampol', 'Halal'],
                'gallery' => ['/images/spots/spot_294_nasi_goreng_babat_pak_karmin_mberok_1.webp', '/images/spots/spot_294_nasi_goreng_babat_pak_karmin_mberok_2.webp'],
            ],
            [
                'cat' => 'Nasi & Lauk',
                'name' => 'Babat Gongso Pak Taman Semarang',
                'signature' => 'Babat Gongso Pedas Manis + Nasi',
                'desc' => 'Spesialis babat gongso bertekstur lembut dengan bumbu bawang merah, cabai rawit, dan kecap karamel yang medok di kawasan Stadion Diponegoro.',
                'address' => 'Jl. Stadion Selatan, Karangkidul, Semarang Tengah, Kota Semarang',
                'lat' => -6.988820, 'lng' => 110.427250, 'price' => 30000, 'hours' => '17:00 - 23:00',
                'tags' => ['Kota Semarang', 'Buka Malam', 'Pedas Nampol', 'Halal'],
                'gallery' => ['/images/spots/spot_295_babat_gongso_pak_taman_semarang_1.webp', '/images/spots/spot_295_babat_gongso_pak_taman_semarang_2.webp'],
            ],
            [
                'cat' => 'Makanan Berkuah',
                'name' => 'Soto Bokoran 1949 Semarang',
                'signature' => 'Soto Ayam Kampung + Sate Kerang',
                'desc' => 'Salah satu soto ayam tertua di Semarang sejak 1949. Kuah kaldu ayam kampung bening kekuningan yang ringan namun kaya rasa bawang putih goreng, lengkap dengan perkedel dan sate ayam.',
                'address' => 'Jl. Plampitan No. 55, Bangunharjo, Semarang Tengah, Kota Semarang',
                'lat' => -6.979420, 'lng' => 110.424310, 'price' => 22000, 'hours' => '06:00 - 14:00',
                'tags' => ['Kota Semarang', 'Legendaris', 'Kuah Rempah', 'Halal'],
                'gallery' => ['/images/spots/spot_296_soto_bokoran_1949_semarang_1.webp', '/images/spots/spot_296_soto_bokoran_1949_semarang_2.webp'],
            ],
            [
                'cat' => 'Makanan Berkuah',
                'name' => 'Soto Ayam Pak Man Pamularsih',
                'signature' => 'Soto Ayam Mangkok Besar + Tempe Garit',
                'desc' => 'Soto ayam Semarang favorit warga Semarang Barat dengan porsi mengenyangkan, kuah segar wangi seledri, serta deretan sate kerang, sate telur puyuh, dan tempe goreng renyah.',
                'address' => 'Jl. Pamularsih Raya No. 32, Salamanmloyo, Semarang Barat, Kota Semarang',
                'lat' => -6.988510, 'lng' => 110.397620, 'price' => 22000, 'hours' => '07:00 - 19:00',
                'tags' => ['Kota Semarang', 'Ramah Keluarga', 'Kuah Rempah', 'Halal'],
                'gallery' => ['/images/spots/spot_297_soto_ayam_pak_man_pamularsih_1.webp', '/images/spots/spot_297_soto_ayam_pak_man_pamularsih_2.webp'],
            ],
            [
                'cat' => 'Makanan Berkuah',
                'name' => 'Soto Neon Pak Djamin Semarang',
                'signature' => 'Soto Ayam Malam + Sate Kerang',
                'desc' => 'Soto ayam khas Semarang yang justru mulai buka malam hari di kawasan Pringgading. Kuah hangatnya pas untuk santap larut malam dengan pilihan gorengan hangat.',
                'address' => 'Jl. Pringgading No. 54, Brumbungan, Semarang Tengah, Kota Semarang',
                'lat' => -6.981880, 'lng' => 110.427810, 'price' => 18000, 'hours' => '18:00 - 23:30',
                'tags' => ['Kota Semarang', 'Buka Malam', 'Murah Meriah', 'Halal'],
                'gallery' => ['/images/spots/spot_298_soto_neon_pak_djamin_semarang_1.webp', '/images/spots/spot_298_soto_neon_pak_djamin_semarang_2.webp'],
            ],
            [
                'cat' => 'Makanan Berkuah',
                'name' => 'Warung Asem-Asem Koh Liem Semarang',
                'signature' => 'Asem-Asem Daging Sapi Legendaris',
                'desc' => 'Pelopor asem-asem daging sapi di Semarang sejak 1978. Perpaduan daging sandung lamur empuk, belimbing wuluh, tomat hijau, cabai utuh, dan kuah asam manis gurih yang menyegarkan.',
                'address' => 'Jl. Karanganyar No. 28, Gabahan, Semarang Tengah, Kota Semarang',
                'lat' => -6.981190, 'lng' => 110.422280, 'price' => 38000, 'hours' => '07:00 - 17:00',
                'tags' => ['Kota Semarang', 'Legendaris', 'Kuah Rempah', 'Ramah Keluarga'],
                'gallery' => ['/images/spots/spot_299_warung_asem_asem_koh_liem_semarang_1.webp', '/images/spots/spot_299_warung_asem_asem_koh_liem_semarang_2.webp'],
            ],
            [
                'cat' => 'Makanan Berkuah',
                'name' => 'Gulai Kambing Bustaman Pak Sabar',
                'signature' => 'Gulai Kambing Tanpa Santan + Nasi',
                'desc' => 'Gulai kambing khas Kampung Bustaman sejak 1969 yang dimasak tanpa santan melainkan memakai srundeng kelapa sangrai dan rempah cengkih kayu manis sehingga gurih ringan dan tidak enek.',
                'address' => 'Belakang Gereja Blenduk, Kota Lama, Tanjung Mas, Semarang Utara, Kota Semarang',
                'lat' => -6.968450, 'lng' => 110.427920, 'price' => 30000, 'hours' => '08:00 - 15:00',
                'tags' => ['Kota Semarang', 'Legendaris', 'Kuah Rempah', 'Halal'],
                'gallery' => ['/images/spots/spot_300_gulai_kambing_bustaman_pak_sabar_1.webp', '/images/spots/spot_300_gulai_kambing_bustaman_pak_sabar_2.webp'],
            ],
            [
                'cat' => 'Seafood & Olahan Laut',
                'name' => 'Kepala Manyung Bu Fat Krobokan',
                'signature' => 'Mangut Kepala Manyung Pedas Asap',
                'desc' => 'Ikon kuliner mangut kepala ikan manyung asap khas Semarang sejak 1969. Dimasak dalam kuah santan kemerahan penuh cabai rawit, kemangi, dan aroma asap kayu bakar yang menggugah selera.',
                'address' => 'Jl. Ariloka, Krobokan, Semarang Barat, Kota Semarang',
                'lat' => -6.973620, 'lng' => 110.397410, 'price' => 45000, 'hours' => '07:00 - 20:00',
                'is_promoted' => true,
                'tags' => ['Kota Semarang', 'Legendaris', 'Pedas Nampol', 'Ramah Keluarga', 'Halal'],
                'gallery' => ['/images/spots/spot_301_kepala_manyung_bu_fat_krobokan_1.webp', '/images/spots/spot_301_kepala_manyung_bu_fat_krobokan_2.webp'],
            ],
            [
                'cat' => 'Nasi & Lauk',
                'name' => 'Gudeg Koyor Mbak Tum Peterongan',
                'signature' => 'Nasi Gudeg Koyor Urat Sapi & Sambal Goreng',
                'desc' => 'Kuliner malam legendaris di kawasan Wonodri-Peterongan sejak 1991. Gudeg nangka manis gurih dipadukan koyor urat sapi super empuk, opor ayam kampung, dan krecek pedas.',
                'address' => 'Jl. Wonodri Krajan No. 1, Wonodri, Semarang Selatan, Kota Semarang',
                'lat' => -6.996340, 'lng' => 110.429210, 'price' => 32000, 'hours' => '17:00 - 23:30',
                'tags' => ['Kota Semarang', 'Legendaris', 'Buka Malam', 'Halal'],
                'gallery' => ['/images/spots/spot_302_gudeg_koyor_mbak_tum_peterongan_1.webp', '/images/spots/spot_302_gudeg_koyor_mbak_tum_peterongan_2.webp'],
            ],
            [
                'cat' => 'Nasi & Lauk',
                'name' => 'Gudeg Abimanyu Semarang',
                'signature' => 'Nasi Gudeg Koyor Pagi Komplit',
                'desc' => 'Gudeg khas Semarang bercita rasa lebih gurih tidak terlalu manis dengan koyor sapi lembut, telur pindang, dan tahu bacem hangat untuk sarapan sejak 1970-an.',
                'address' => 'Jl. Abimanyu VII No. 6, Pindrikan Lor, Semarang Tengah, Kota Semarang',
                'lat' => -6.982760, 'lng' => 110.406820, 'price' => 28000, 'hours' => '06:00 - 13:00',
                'tags' => ['Kota Semarang', 'Legendaris', 'Halal'],
                'gallery' => ['/images/spots/spot_303_gudeg_abimanyu_semarang_1.webp', '/images/spots/spot_303_gudeg_abimanyu_semarang_2.webp'],
            ],
            [
                'cat' => 'Oleh-Oleh & Buah Tangan Jawa',
                'name' => 'Bandeng Juwana Elrina Pandanaran',
                'signature' => 'Bandeng Duri Lunak Vacuum & Otak-Otak',
                'desc' => 'Pusat oleh-oleh bandeng presto duri lunak paling tersohor di Semarang sejak 1981. Menyediakan bandeng asap, bandeng teriyaki, otak-otak bandeng, hingga aneka jajanan khas Jawa Tengah.',
                'address' => 'Jl. Pandanaran No. 57, Randusari, Semarang Selatan, Kota Semarang',
                'lat' => -6.986920, 'lng' => 110.415280, 'price' => 45000, 'hours' => '07:00 - 22:00',
                'tags' => ['Kota Semarang', 'Legendaris', 'Oleh-Oleh Khas', 'Ramah Keluarga', 'Halal'],
                'gallery' => ['/images/spots/spot_304_bandeng_juwana_elrina_pandanaran_1.webp', '/images/spots/spot_304_bandeng_juwana_elrina_pandanaran_2.webp'],
            ],
            [
                'cat' => 'Oleh-Oleh & Buah Tangan Jawa',
                'name' => 'Wingko Babat Cap Kereta Api Semarang',
                'signature' => 'Wingko Babat Kelapa Muda Original',
                'desc' => 'Wingko babat legendaris sejak 1946 di dekat Stasiun Tawang yang dipanggang di atas bara arang. Harum kelapa parut segar dan ketan legit dengan varian original, nangka, cokelat, dan durian.',
                'address' => 'Jl. Cendrawasih No. 14, Purwodinatan, Semarang Tengah, Kota Semarang',
                'lat' => -6.968210, 'lng' => 110.431050, 'price' => 35000, 'hours' => '07:00 - 19:00',
                'tags' => ['Kota Semarang', 'Legendaris', 'Oleh-Oleh Khas', 'Halal'],
                'gallery' => ['/images/spots/spot_305_wingko_babat_cap_kereta_api_semaran_1.webp', '/images/spots/spot_305_wingko_babat_cap_kereta_api_semaran_2.webp'],
            ],
            [
                'cat' => 'Jajanan Tradisional',
                'name' => 'Lumpia Mbak Lien Pemuda Semarang',
                'signature' => 'Lumpia Basah & Goreng Rebung Udang',
                'desc' => 'Penerus generasi asli lumpia Semarang yang terkenal dengan kulit tipis renyah dan isian rebung manis gurih tanpa aroma menyengat, lengkap dengan acar, lokio, dan saus kental.',
                'address' => 'Jl. Pemuda Gang Grajen No. 1, Pandansari, Semarang Tengah, Kota Semarang',
                'lat' => -6.979780, 'lng' => 110.419350, 'price' => 23000, 'hours' => '08:30 - 21:30',
                'tags' => ['Kota Semarang', 'Legendaris', 'Oleh-Oleh Khas', 'Halal'],
                'gallery' => ['/images/spots/spot_306_lumpia_mbak_lien_pemuda_semarang_1.webp', '/images/spots/spot_306_lumpia_mbak_lien_pemuda_semarang_2.webp'],
            ],
            [
                'cat' => 'Jajanan Tradisional',
                'name' => 'Lumpia Mataram Semarang',
                'signature' => 'Lumpia Spesial Ayam Udang Rebung',
                'desc' => 'Kedai lumpia klasik di koridor MT Haryono yang selalu menyajikan lumpia goreng hangat langsung dari wajan dengan saus manis kental khas Semarang.',
                'address' => 'Jl. MT Haryono No. 533A, Karangkidul, Semarang Tengah, Kota Semarang',
                'lat' => -6.989620, 'lng' => 110.431650, 'price' => 21000, 'hours' => '07:00 - 20:00',
                'tags' => ['Kota Semarang', 'Oleh-Oleh Khas', 'Halal'],
                'gallery' => ['/images/spots/spot_307_lumpia_mataram_semarang_1.webp', '/images/spots/spot_307_lumpia_mataram_semarang_2.webp'],
            ],
            [
                'cat' => 'Street Food',
                'name' => 'Tahu Pong Gajah Mada Semarang',
                'signature' => 'Tahu Pong Komplit Gimbal & Telur',
                'desc' => 'Tahu kopong goreng garing legendaris sejak 1949 dengan siraman kuah petis kecap bawang putih, acar lobak segar, gimbal udang, dan telur rebus goreng.',
                'address' => 'Jl. Gajahmada No. 63B, Kembangsari, Semarang Tengah, Kota Semarang',
                'lat' => -6.982050, 'lng' => 110.418890, 'price' => 26000, 'hours' => '11:00 - 21:30',
                'tags' => ['Kota Semarang', 'Legendaris', 'Street Food', 'Halal'],
                'gallery' => ['/images/spots/spot_308_tahu_pong_gajah_mada_semarang_1.webp', '/images/spots/spot_308_tahu_pong_gajah_mada_semarang_2.webp'],
            ],
            [
                'cat' => 'Street Food',
                'name' => 'Tahu Gimbal Haji Edy Pleburan',
                'signature' => 'Tahu Gimbal Telur Ceplok Bumbu Kacang',
                'desc' => 'Sajian tahu gimbal porsi mantap di kawasan Pleburan dengan gimbal udang garing, lontong lembut, kubis segar, dan sambal kacang ulek dadakan beraroma petis.',
                'address' => 'Jl. Pleburan Barat No. 18, Pleburan, Semarang Selatan, Kota Semarang',
                'lat' => -6.995180, 'lng' => 110.424150, 'price' => 22000, 'hours' => '11:00 - 21:00',
                'tags' => ['Kota Semarang', 'Street Food', 'Murah Meriah', 'Halal'],
                'gallery' => ['/images/spots/spot_309_tahu_gimbal_haji_edy_pleburan_1.webp', '/images/spots/spot_309_tahu_gimbal_haji_edy_pleburan_2.webp'],
            ],
            [
                'cat' => 'Street Food',
                'name' => 'Tahu Petis Prasojo Simpang Lima',
                'signature' => 'Tahu Pong Isi Petis Hitam Hangat',
                'desc' => 'Camilan malam paling dicari di lapangan Simpang Lima sejak 1980. Tahu goreng panas dibelah dan diisi sambal petis udang hitam manis pedas dengan cabai rawit hijau segar.',
                'address' => 'Kawasan Simpang Lima (Depan Masjid Baiturrahman), Semarang Tengah, Kota Semarang',
                'lat' => -6.990150, 'lng' => 110.422920, 'price' => 12000, 'hours' => '16:30 - 23:00',
                'tags' => ['Kota Semarang', 'Street Food', 'Buka Malam', 'Murah Meriah', 'Halal'],
                'gallery' => ['/images/spots/spot_310_tahu_petis_prasojo_simpang_lima_1.webp', '/images/spots/spot_310_tahu_petis_prasojo_simpang_lima_2.webp'],
            ],
            [
                'cat' => 'Street Food',
                'name' => 'Pisang Plenet Pak Yuli Pemuda',
                'signature' => 'Pisang Plenet Bakar Nanas Keju Cokelat',
                'desc' => 'Jajanan khas Semarang sejak 1952: pisang kepok bakar yang dipipihkan ("diplenet") di atas arang lalu dioles margarin, selai nanas rumahan, meses cokelat, dan keju parut.',
                'address' => 'Jl. Pemuda No. 33, Pandansari, Semarang Tengah, Kota Semarang',
                'lat' => -6.976540, 'lng' => 110.422090, 'price' => 14000, 'hours' => '10:30 - 17:00',
                'tags' => ['Kota Semarang', 'Legendaris', 'Street Food', 'Murah Meriah', 'Halal'],
                'gallery' => ['/images/spots/spot_311_pisang_plenet_pak_yuli_pemuda_1.webp', '/images/spots/spot_311_pisang_plenet_pak_yuli_pemuda_2.webp'],
            ],
            [
                'cat' => 'Wedangan & Minuman Jawa',
                'name' => 'Es Puter Cong Lik KH Ahmad Dahlan',
                'signature' => 'Es Puter Durian Alpukat Kelapa Muda',
                'desc' => 'Es puter tradisional legendaris Semarang dengan tekstur santan lembut gurih dan potongan daging durian asli, alpukat, kelapa muda, serta sagu mutiara yang menyegarkan malam hari.',
                'address' => 'Jl. KH Ahmad Dahlan No. 11, Karangkidul, Semarang Tengah, Kota Semarang',
                'lat' => -6.988560, 'lng' => 110.425620, 'price' => 20000, 'hours' => '18:00 - 23:00',
                'tags' => ['Kota Semarang', 'Legendaris', 'Buka Malam', 'Halal'],
                'gallery' => ['/images/spots/spot_312_es_puter_cong_lik_kh_ahmad_dahlan_1.webp', '/images/spots/spot_312_es_puter_cong_lik_kh_ahmad_dahlan_2.webp'],
            ],
            [
                'cat' => 'Wedangan & Minuman Jawa',
                'name' => 'Es Pankuk Pak Yono Pecinan',
                'signature' => 'Es Pankuk Tape Cokelat Roti',
                'desc' => 'Minuman es klasik mirip es krim jadul buatan sendiri dengan kombinasi susu, cokelat, tape ketan, dan roti tawar yang populer di kawasan Pecinan sejak puluhan tahun lalu.',
                'address' => 'Jl. Wotgandul Timur No. 12, Kranggan, Semarang Tengah, Kota Semarang',
                'lat' => -6.977610, 'lng' => 110.425980, 'price' => 15000, 'hours' => '10:00 - 17:00',
                'tags' => ['Kota Semarang', 'Legendaris', 'Murah Meriah', 'Halal'],
                'gallery' => ['/images/spots/spot_313_es_pankuk_pak_yono_pecinan_1.webp', '/images/spots/spot_313_es_pankuk_pak_yono_pecinan_2.webp'],
            ],
            [
                'cat' => 'Wedangan & Minuman Jawa',
                'name' => 'Wedang Tahu Bu Kardi Pekojan',
                'signature' => 'Wedang Tahu Kembang Tahu Kuah Jahe',
                'desc' => 'Kembang tahu sutra hangat yang lembut di mulut, disiram kuah jahe gula merah wangi serai dan pandan. Cocok dinikmati pagi atau sore hari saat cuaca Semarang berangin.',
                'address' => 'Jl. Pekojan No. 34, Purwodinatan, Semarang Tengah, Kota Semarang',
                'lat' => -6.973950, 'lng' => 110.426850, 'price' => 12000, 'hours' => '06:30 - 16:00',
                'tags' => ['Kota Semarang', 'Murah Meriah', 'Kuah Rempah', 'Halal'],
                'gallery' => ['/images/spots/spot_314_wedang_tahu_bu_kardi_pekojan_1.webp', '/images/spots/spot_314_wedang_tahu_bu_kardi_pekojan_2.webp'],
            ],
            [
                'cat' => 'Mie Khas Daerah',
                'name' => 'Bakmi Jowo Pak Gareng Wotgandul',
                'signature' => 'Bakmi Godog & Goreng Arang Telur Bebek',
                'desc' => 'Bakmi Jawa legendaris sejak 1970 yang dimasak satu per satu di atas anglo arang dengan kaldu ayam kampung kental dan telur bebek sehingga aromanya sangat khas.',
                'address' => 'Jl. Wotgandul Dalam No. 171, Gabahan, Semarang Tengah, Kota Semarang',
                'lat' => -6.979120, 'lng' => 110.424890, 'price' => 28000, 'hours' => '11:00 - 22:00',
                'tags' => ['Kota Semarang', 'Legendaris', 'Masak Anglo Arang', 'Buka Malam', 'Halal'],
                'gallery' => ['/images/spots/spot_315_bakmi_jowo_pak_gareng_wotgandul_1.webp', '/images/spots/spot_315_bakmi_jowo_pak_gareng_wotgandul_2.webp'],
            ],
            [
                'cat' => 'Mie Khas Daerah',
                'name' => 'Bakmi Jowo Pak Doel Noemani Semarang',
                'signature' => 'Bakmi Nyemek Ayam Kampung Anglo',
                'desc' => 'Warung bakmi Jawa populer di kawasan Pemuda dengan racikan bakmi nyemek berkuah kental gurih, potongan daging ayam kampung melimpah, dan taburan bawang goreng renyah.',
                'address' => 'Jl. Pemuda No. 117, Sekayu, Semarang Tengah, Kota Semarang',
                'lat' => -6.981340, 'lng' => 110.414920, 'price' => 27000, 'hours' => '16:00 - 23:00',
                'tags' => ['Kota Semarang', 'Masak Anglo Arang', 'Buka Malam', 'Halal'],
                'gallery' => ['/images/spots/spot_316_bakmi_jowo_pak_doel_noemani_semaran_1.webp', '/images/spots/spot_316_bakmi_jowo_pak_doel_noemani_semaran_2.webp'],
            ],
            [
                'cat' => 'Mie Khas Daerah',
                'name' => 'Mie Titee Grajen Semarang',
                'signature' => 'Mie Kuah Kental Udang & Telur',
                'desc' => 'Mie kuah kental peranakan khas Semarang berbahan kuah kaldu gurih dengan topping udang segar, daun kucai, bawang putih goreng, dan perasan jeruk nipis.',
                'address' => 'Jl. MT Haryono No. 312, Jagalan, Semarang Tengah, Kota Semarang',
                'lat' => -6.982290, 'lng' => 110.431020, 'price' => 26000, 'hours' => '09:00 - 20:00',
                'tags' => ['Kota Semarang', 'Legendaris', 'Kuah Rempah'],
                'gallery' => ['/images/spots/spot_317_mie_titee_grajen_semarang_1.webp', '/images/spots/spot_317_mie_titee_grajen_semarang_2.webp'],
            ],
            [
                'cat' => 'Mie Khas Daerah',
                'name' => 'Mie Kopyok Pak Dhuwur Cabang Banyumanik',
                'signature' => 'Mie Kopyok Komplit Lontong & Karak',
                'desc' => 'Pilihan praktis menikmati mie kopyok khas Semarang bagi warga Semarang Atas (Banyumanik & Tembalang) dengan kuah bawang gurih segar dan remahan kerupuk karak.',
                'address' => 'Jl. Setiabudi No. 112, Srondol Kulon, Banyumanik, Kota Semarang',
                'lat' => -7.062850, 'lng' => 110.413920, 'price' => 17000, 'hours' => '08:00 - 17:00',
                'tags' => ['Kota Semarang', 'Murah Meriah', 'Halal'],
                'gallery' => ['/images/spots/spot_318_mie_kopyok_pak_dhuwur_cabang_banyum_1.webp', '/images/spots/spot_318_mie_kopyok_pak_dhuwur_cabang_banyum_2.webp'],
            ],
            [
                'cat' => 'Sate & Bakaran Jawa',
                'name' => 'Sate & Gule Kambing 29 Kota Lama',
                'signature' => 'Sate Buntel & Sate Kambing Muda',
                'desc' => 'Kuliner sate kambing legendaris sejak 1945 di seberang Gereja Blenduk Kota Lama. Sate daging kambing muda tanpa lemak dan sate buntel empuk beraroma arang wangi.',
                'address' => 'Jl. Letjen Suprapto No. 29, Purwodinatan, Semarang Utara, Kota Semarang',
                'lat' => -6.968120, 'lng' => 110.427250, 'price' => 48000, 'hours' => '08:00 - 21:00',
                'tags' => ['Kota Semarang', 'Legendaris', 'Ramah Keluarga', 'Halal'],
                'gallery' => ['/images/spots/spot_319_sate_gule_kambing_29_kota_lama_1.webp', '/images/spots/spot_319_sate_gule_kambing_29_kota_lama_2.webp'],
            ],
            [
                'cat' => 'Sate & Bakaran Jawa',
                'name' => 'Sate Kambing Pak Kempleng Banyumanik',
                'signature' => 'Sate Sapi & Kambing Bumbu Kecap',
                'desc' => 'Cabang populer di Semarang Atas dengan potongan daging sate besar empuk berbalut bumbu rempah ketumbar manis gurih, disajikan bersama sambal kecap irisan bawang merah.',
                'address' => 'Jl. Jati Raya No. 18, Srondol Wetan, Banyumanik, Kota Semarang',
                'lat' => -7.067420, 'lng' => 110.418250, 'price' => 42000, 'hours' => '09:00 - 21:00',
                'tags' => ['Kota Semarang', 'Ramah Keluarga', 'Halal'],
                'gallery' => ['/images/spots/spot_320_sate_kambing_pak_kempleng_banyumani_1.webp', '/images/spots/spot_320_sate_kambing_pak_kempleng_banyumani_2.webp'],
            ],
            [
                'cat' => 'Nasi & Lauk',
                'name' => 'Ayam Goreng Pak Supar Semarang',
                'signature' => 'Ayam Kampung Goreng & Ati Ampela',
                'desc' => 'Ayam kampung goreng legendaris sejak 1974 di Jalan Moh. Suyudi. Dimarinasi bumbu rempah rahasia dan digoreng sempurna sehingga dagingnya juicy di dalam dengan sambal tomat pedas manis.',
                'address' => 'Jl. Moh. Suyudi No. 48, Miroto, Semarang Tengah, Kota Semarang',
                'lat' => -6.984480, 'lng' => 110.414050, 'price' => 35000, 'hours' => '10:00 - 22:00',
                'tags' => ['Kota Semarang', 'Legendaris', 'Ramah Keluarga', 'Halal'],
                'gallery' => ['/images/spots/spot_321_ayam_goreng_pak_supar_semarang_1.webp', '/images/spots/spot_321_ayam_goreng_pak_supar_semarang_2.webp'],
            ],
            [
                'cat' => 'Nasi & Lauk',
                'name' => 'Nasi Pindang Kudus & Soto Sapi Gajah Mada',
                'signature' => 'Nasi Pindang Daun Melinjo Daging Sapi',
                'desc' => 'Nasi pindang kuah kluwek gurih dengan irisan daging sapi empuk dan daun melinjo (so) khas Kudus yang telah menjadi favorit makan siang dan malam warga Semarang.',
                'address' => 'Jl. Gajahmada No. 98B, Miroto, Semarang Tengah, Kota Semarang',
                'lat' => -6.984120, 'lng' => 110.418950, 'price' => 26000, 'hours' => '06:00 - 22:00',
                'tags' => ['Kota Semarang', 'Legendaris', 'Kuah Rempah', 'Halal'],
                'gallery' => ['/images/spots/spot_322_nasi_pindang_kudus_soto_sapi_gajah__1.webp', '/images/spots/spot_322_nasi_pindang_kudus_soto_sapi_gajah__2.webp'],
            ],
            [
                'cat' => 'Nasi & Lauk',
                'name' => 'Nasi Ayam Bu Sami Pojok Matahari',
                'signature' => 'Nasi Ayam Tengah Malam + Krecek',
                'desc' => 'Penyelamat lapar tengah malam legendaris di pojok Simpang Lima sejak 1975. Nasi gurih beralas daun pisang dengan opor ayam suwir, sayur labu, tahu bacem, dan aneka sate tusuk.',
                'address' => 'Pojok Simpang Lima (Samping Mall Ciputra), Pekunden, Semarang Tengah, Kota Semarang',
                'lat' => -6.989510, 'lng' => 110.423450, 'price' => 19000, 'hours' => '22:00 - 05:00',
                'tags' => ['Kota Semarang', 'Legendaris', 'Buka Malam', 'Murah Meriah', 'Halal'],
                'gallery' => ['/images/spots/spot_323_nasi_ayam_bu_sami_pojok_matahari_1.webp', '/images/spots/spot_323_nasi_ayam_bu_sami_pojok_matahari_2.webp'],
            ],
            [
                'cat' => 'Nasi & Lauk',
                'name' => 'Pecel Bu Sumo Kyai Saleh Semarang',
                'signature' => 'Nasi Pecel Koyor & Empal Goreng',
                'desc' => 'Nasi pecel legendaris sejak 1965 di kawasan Kyai Saleh. Sayuran rebus segar disiram sambal kacang wangi daun jeruk, istimewa saat dipadukan dengan koyor lembut dan empal sapi.',
                'address' => 'Jl. Kyai Saleh No. 10, Mugassari, Semarang Selatan, Kota Semarang',
                'lat' => -6.992210, 'lng' => 110.416340, 'price' => 24000, 'hours' => '06:00 - 16:00',
                'tags' => ['Kota Semarang', 'Legendaris', 'Halal'],
                'gallery' => ['/images/spots/spot_324_pecel_bu_sumo_kyai_saleh_semarang_1.webp', '/images/spots/spot_324_pecel_bu_sumo_kyai_saleh_semarang_2.webp'],
            ],
            [
                'cat' => 'Nasi & Lauk',
                'name' => 'Pecel Mbok Sador Simpang Lima',
                'signature' => 'Nasi Pecel Sambal Tumpang & Paru',
                'desc' => 'Kuliner sore hingga malam yang selalu antre di Simpang Lima. Keunggulannya ada pada perpaduan bumbu pecel gurih pedas dengan aneka lauk goreng seperti babat, iso, paru, dan telur ceplok.',
                'address' => 'Jl. Pahlawan No. 1 (Kawasan Simpang Lima), Pleburan, Semarang Selatan, Kota Semarang',
                'lat' => -6.991250, 'lng' => 110.422710, 'price' => 22000, 'hours' => '17:30 - 22:30',
                'tags' => ['Kota Semarang', 'Buka Malam', 'Street Food', 'Halal'],
                'gallery' => ['/images/spots/spot_325_pecel_mbok_sador_simpang_lima_1.webp', '/images/spots/spot_325_pecel_mbok_sador_simpang_lima_2.webp'],
            ],
            [
                'cat' => 'Makanan Berkuah',
                'name' => 'Bakso Mawardi Citarum Semarang',
                'signature' => 'Bakso Urat & Babat Kuah Kaldu Sapi',
                'desc' => 'Bakso sapi legendaris Semarang Timur yang terkenal dengan bakso urat kenyal, tambahan potongan babat iso empuk, dan kuah kaldu tulang sapi bening yang kaya rasa.',
                'address' => 'Jl. Citarum No. 40, Mlatiharjo, Semarang Timur, Kota Semarang',
                'lat' => -6.976240, 'lng' => 110.439850, 'price' => 23000, 'hours' => '09:00 - 21:00',
                'tags' => ['Kota Semarang', 'Legendaris', 'Kuah Rempah', 'Halal'],
                'gallery' => ['/images/spots/spot_326_bakso_mawardi_citarum_semarang_1.webp', '/images/spots/spot_326_bakso_mawardi_citarum_semarang_2.webp'],
            ],
            [
                'cat' => 'Makanan Berkuah',
                'name' => 'Bakso Doa Ibu Sompok Semarang',
                'signature' => 'Bakso Komplit Tetelan Sapi',
                'desc' => 'Warung bakso favorit kawasan Sompok & Lamper dengan daging bakso padat berasa sapi asli serta mangkuk berlimpah tetelan empuk dan pangsit goreng.',
                'address' => 'Jl. Sompok Baru No. 57, Peterongan, Semarang Selatan, Kota Semarang',
                'lat' => -7.001850, 'lng' => 110.433720, 'price' => 22000, 'hours' => '10:00 - 21:00',
                'tags' => ['Kota Semarang', 'Murah Meriah', 'Ramah Keluarga', 'Halal'],
                'gallery' => ['/images/spots/spot_327_bakso_doa_ibu_sompok_semarang_1.webp', '/images/spots/spot_327_bakso_doa_ibu_sompok_semarang_2.webp'],
            ],
            [
                'cat' => 'Makanan Berkuah',
                'name' => 'Garang Asem Sari Rasa Tembalang',
                'signature' => 'Garang Asem Ayam Kampung Kukus Daun Pisang',
                'desc' => 'Ayam kampung empuk yang dikukus dalam bungkusan daun pisang bersama santan ringan, belimbing wuluh, tomat, dan cabai rawit di area kampus Undip Tembalang.',
                'address' => 'Jl. Prof. Soedarto SH No. 24, Tembalang, Kota Semarang',
                'lat' => -7.053180, 'lng' => 110.435620, 'price' => 26000, 'hours' => '08:00 - 20:30',
                'tags' => ['Kota Semarang', 'Kuah Rempah', 'Ramah Keluarga', 'Halal'],
                'gallery' => ['/images/spots/spot_328_garang_asem_sari_rasa_tembalang_1.webp', '/images/spots/spot_328_garang_asem_sari_rasa_tembalang_2.webp'],
            ],
            [
                'cat' => 'Nasi & Lauk',
                'name' => 'Bebek Goreng Pak Thori Gunungpati',
                'signature' => 'Bebek Goreng Sambal Ijo & Kremes',
                'desc' => 'Destinasi kuliner bebek goreng empuk dan sambal hijau segar di kawasan sejuk Gunungpati, Semarang, sangat diminati mahasiswa UNNES dan keluarga.',
                'address' => 'Jl. Raya Sekaran No. 15, Sekaran, Gunungpati, Kota Semarang',
                'lat' => -7.054820, 'lng' => 110.391750, 'price' => 27000, 'hours' => '10:00 - 21:30',
                'tags' => ['Kota Semarang', 'Pedas Nampol', 'Ramah Keluarga', 'Halal'],
                'gallery' => ['/images/spots/spot_329_bebek_goreng_pak_thori_gunungpati_1.webp', '/images/spots/spot_329_bebek_goreng_pak_thori_gunungpati_2.webp'],
            ],
            [
                'cat' => 'Nasi & Lauk',
                'name' => 'Ayam & Bebek Penyet Mas Kobis Tembalang',
                'signature' => 'Bebek Penyet Sambal Korek & Kol Goreng',
                'desc' => 'Spot makan favorit area Tembalang dengan bebek dan ayam goreng gurih, kol goreng renyah, serta sambal bawang pedas yang bisa diatur tingkat kepedasannya.',
                'address' => 'Jl. Banjarsari Selatan No. 41, Tembalang, Kota Semarang',
                'lat' => -7.058740, 'lng' => 110.439820, 'price' => 23000, 'hours' => '10:00 - 22:00',
                'tags' => ['Kota Semarang', 'Pedas Nampol', 'Murah Meriah', 'Halal'],
                'gallery' => ['/images/spots/spot_330_ayam_bebek_penyet_mas_kobis_tembala_1.webp', '/images/spots/spot_330_ayam_bebek_penyet_mas_kobis_tembala_2.webp'],
            ],
            [
                'cat' => 'Seafood & Olahan Laut',
                'name' => 'Seafood Pak Sangklak Pantai Marina',
                'signature' => 'Kepiting Saus Padang & Kakap Bakar Madu',
                'desc' => 'Restoran seafood pinggir laut kawasan Pantai Marina Semarang Barat dengan pilihan ikan laut segar, udang saus mentega, cumi goreng tepung, dan suasana angin laut sore hari.',
                'address' => 'Jl. Marina Raya No. 8, Tawangsari, Semarang Barat, Kota Semarang',
                'lat' => -6.952410, 'lng' => 110.391180, 'price' => 55000, 'hours' => '11:00 - 22:00',
                'tags' => ['Kota Semarang', 'Ramah Keluarga', 'Buka Malam', 'Halal'],
                'gallery' => ['/images/spots/spot_331_seafood_pak_sangklak_pantai_marina_1.webp', '/images/spots/spot_331_seafood_pak_sangklak_pantai_marina_2.webp'],
            ],
            [
                'cat' => 'Seafood & Olahan Laut',
                'name' => 'Warung Ikan Bakar Cianjur & Mangut Pedurungan',
                'signature' => 'Gurame Bakar Kecap & Sambal Mangga',
                'desc' => 'Kuliner keluarga di kawasan Majapahit Pedurungan dengan gurame bakar arang berbumbu kecap rempah, sayur asem segar, dan sambal mangga muda.',
                'address' => 'Jl. Brigjen Sudiarto (Majapahit) No. 285, Palebon, Pedurungan, Kota Semarang',
                'lat' => -7.004620, 'lng' => 110.463810, 'price' => 40000, 'hours' => '10:00 - 21:30',
                'tags' => ['Kota Semarang', 'Ramah Keluarga', 'Halal'],
                'gallery' => ['/images/spots/spot_332_warung_ikan_bakar_cianjur_mangut_pe_1.webp', '/images/spots/spot_332_warung_ikan_bakar_cianjur_mangut_pe_2.webp'],
            ],
            [
                'cat' => 'Restoran Kolonial',
                'name' => 'Spiegel Bar & Bistro Kota Lama',
                'signature' => 'Classic Heritage Steak & Kopi Tubruk Jawa',
                'desc' => 'Bistro bergaya kolonial di dalam gedung cagar budaya tahun 1895 Kota Lama Semarang. Menyajikan perpaduan menu kolonial klasik, pasta, dan kopi Nusantara.',
                'address' => 'Jl. Letjen Suprapto No. 34, Tanjung Mas, Semarang Utara, Kota Semarang',
                'lat' => -6.968390, 'lng' => 110.427580, 'price' => 65000, 'hours' => '10:00 - 23:00',
                'tags' => ['Kota Semarang', 'Ramah Keluarga', 'Buka Malam'],
                'gallery' => ['/images/spots/spot_333_spiegel_bar_bistro_kota_lama_1.webp', '/images/spots/spot_333_spiegel_bar_bistro_kota_lama_2.webp'],
            ],
            [
                'cat' => 'Kuliner Keraton & Tradisional',
                'name' => 'Kampung Laut Resto & Pemancingan Semarang',
                'signature' => 'Gurame Asam Manis & Bandeng Kropok',
                'desc' => 'Restoran saung terapung ikonik di Semarang Barat dengan menu khas Nusantara seperti bandeng kropok, gurame bakar kecap, dan udang bakar madu untuk jamuan keluarga besar.',
                'address' => 'Puri Maerokoco Tawang Mas, Semarang Barat, Kota Semarang',
                'lat' => -6.959850, 'lng' => 110.388640, 'price' => 58000, 'hours' => '11:00 - 22:00',
                'tags' => ['Kota Semarang', 'Ramah Keluarga', 'Halal'],
                'gallery' => ['/images/spots/spot_334_kampung_laut_resto_pemancingan_sema_1.webp', '/images/spots/spot_334_kampung_laut_resto_pemancingan_sema_2.webp'],
            ],
            [
                'cat' => 'Makanan Berkuah',
                'name' => 'Soto Seger Mbok Giyem Ngaliyan',
                'signature' => 'Soto Daging Sapi Mangkok Kecil + Mendoan',
                'desc' => 'Soto bening khas Jawa Tengah di jalur utama Ngaliyan Semarang Barat. Kuah kaldu sapi segar dengan taburan bawang goreng dan tempe mendoan hangat di tiap meja.',
                'address' => 'Jl. Prof. Dr. Hamka No. 68, Tambakaji, Ngaliyan, Kota Semarang',
                'lat' => -6.998540, 'lng' => 110.348920, 'price' => 16000, 'hours' => '06:00 - 20:00',
                'tags' => ['Kota Semarang', 'Murah Meriah', 'Kuah Rempah', 'Halal'],
                'gallery' => ['/images/spots/spot_335_soto_seger_mbok_giyem_ngaliyan_1.webp', '/images/spots/spot_335_soto_seger_mbok_giyem_ngaliyan_2.webp'],
            ],
            [
                'cat' => 'Nasi & Lauk',
                'name' => 'Swike Kuah & Goreng Karangturi Semarang',
                'signature' => 'Sop Ayam Tauco & Bihun Goreng Khas',
                'desc' => 'Kuliner kuah tauco khas peranakan Purwodadi-Semarang di kawasan Karangturi dengan racikan kuah tauco jahe bawang putih hangat yang telah bertahan lintas generasi.',
                'address' => 'Jl. MT Haryono No. 712, Karangturi, Semarang Timur, Kota Semarang',
                'lat' => -6.995720, 'lng' => 110.432180, 'price' => 30000, 'hours' => '09:00 - 20:30',
                'tags' => ['Kota Semarang', 'Legendaris', 'Kuah Rempah'],
                'gallery' => ['/images/spots/spot_336_swike_kuah_goreng_karangturi_semara_1.webp', '/images/spots/spot_336_swike_kuah_goreng_karangturi_semara_2.webp'],
            ],
            [
                'cat' => 'Street Food',
                'name' => 'Pasar Semawis Pecinan Night Market',
                'signature' => 'Aneka Jajanan Pecinan, Pisang Plenet & Sate',
                'desc' => 'Pusat wisata kuliner malam terbesar di kawasan Pecinan Semarang (Gang Warung) tiap akhir pekan. Lebih dari seratus jajanan tradisional, sate, nasi ayam, es campur, dan kue jadul.',
                'address' => 'Gang Warung No. 50, Kranggan, Semarang Tengah, Kota Semarang',
                'lat' => -6.976890, 'lng' => 110.425420, 'price' => 20000, 'hours' => '18:00 - 23:00',
                'tags' => ['Kota Semarang', 'Street Food', 'Buka Malam', 'Ramah Keluarga'],
                'gallery' => ['/images/spots/spot_337_pasar_semawis_pecinan_night_market_1.webp', '/images/spots/spot_337_pasar_semawis_pecinan_night_market_2.webp'],
            ],
            [
                'cat' => 'Nasi & Lauk',
                'name' => 'Nasi Kucing Pak Gik Gajahmada',
                'signature' => 'Nasi Kucing Sambal Teri & Gorengan Panas',
                'desc' => 'Angkringan legendaris Semarang sejak 1960-an yang buka hingga dini hari. Menyajikan nasi kucing hangat aneka lauk, sate usus, sate telur puyuh, gorengan mendoan, dan wedang jahe.',
                'address' => 'Jl. Inspeksi Kali Semarang (Dekat Gajahmada), Kembangsari, Semarang Tengah, Kota Semarang',
                'lat' => -6.981580, 'lng' => 110.420120, 'price' => 12000, 'hours' => '23:00 - 04:00',
                'tags' => ['Kota Semarang', 'Legendaris', 'Buka Malam', 'Murah Meriah', 'Halal'],
                'gallery' => ['/images/spots/spot_338_nasi_kucing_pak_gik_gajahmada_1.webp', '/images/spots/spot_338_nasi_kucing_pak_gik_gajahmada_2.webp'],
            ],
            [
                'cat' => 'Sate & Bakaran Jawa',
                'name' => 'Sate Ayam Ponorogo Pak Pono Gajahmungkur',
                'signature' => 'Sate Ayam Potongan Fillet Bumbu Kacang Halus',
                'desc' => 'Sate ayam empuk dengan potongan daging memanjang tanpa kulit yang dibakar dengan bumbu manis rempah dan disiram saus kacang lembut di kawasan Gajahmungkur.',
                'address' => 'Jl. S. Parman No. 42, Bendungan, Gajahmungkur, Kota Semarang',
                'lat' => -7.003420, 'lng' => 110.411280, 'price' => 25000, 'hours' => '16:00 - 22:00',
                'tags' => ['Kota Semarang', 'Buka Malam', 'Halal'],
                'gallery' => ['/images/spots/spot_339_sate_ayam_ponorogo_pak_pono_gajahmu_1.webp', '/images/spots/spot_339_sate_ayam_ponorogo_pak_pono_gajahmu_2.webp'],
            ],
            [
                'cat' => 'Makanan Berkuah',
                'name' => 'Soto Ayam Mbak Lin Candisari',
                'signature' => 'Soto Ayam Bening & Sate Telur Puyuh',
                'desc' => 'Warung soto favorit sarapan pagi warga Candisari dan Jatingaleh. Kuah bening hangatnya ringan di perut dengan pelengkap perkedel kentang dan sate kerang manis.',
                'address' => 'Jl. Sultan Agung No. 96, Wonotingal, Candisari, Kota Semarang',
                'lat' => -7.015480, 'lng' => 110.421620, 'price' => 18000, 'hours' => '06:00 - 15:00',
                'tags' => ['Kota Semarang', 'Murah Meriah', 'Kuah Rempah', 'Halal'],
                'gallery' => ['/images/spots/spot_340_soto_ayam_mbak_lin_candisari_1.webp', '/images/spots/spot_340_soto_ayam_mbak_lin_candisari_2.webp'],
            ],
            [
                'cat' => 'Kuliner Keraton & Tradisional',
                'name' => 'Warung Makan Mbah Jingkrak Mijen',
                'signature' => 'Ayam Rambut Setan & Oseng Mercon',
                'desc' => 'Kuliner pedas rumahan khas Semarang dengan pilihan aneka masakan tradisional Jawa seperti ayam suwir pedas, mangut lele, dan sayur lodeh di suasana asri Semarang barat daya.',
                'address' => 'Jl. Raya Cangkiran-Mijen No. 22, Mijen, Kota Semarang',
                'lat' => -7.068920, 'lng' => 110.314250, 'price' => 28000, 'hours' => '09:00 - 20:00',
                'tags' => ['Kota Semarang', 'Pedas Nampol', 'Ramah Keluarga', 'Halal'],
                'gallery' => ['/images/spots/spot_341_warung_makan_mbah_jingkrak_mijen_1.webp', '/images/spots/spot_341_warung_makan_mbah_jingkrak_mijen_2.webp'],
            ],
            [
                'cat' => 'Wedangan & Minuman Jawa',
                'name' => 'Kopi & Wedangan Gula Jawa Gayamsari',
                'signature' => 'Wedang Uwuh Rempah & Mendoan Krispi',
                'desc' => 'Tempat nongkrong santai bergaya wedangan tradisional di kawasan Gayamsari dengan sajian wedang uwuh, kopi klotok gula aren, jadah bakar, dan singkong keju hangat.',
                'address' => 'Jl. Majapahit No. 142, Gayamsari, Kota Semarang',
                'lat' => -6.999820, 'lng' => 110.448950, 'price' => 15000, 'hours' => '15:00 - 23:00',
                'tags' => ['Kota Semarang', 'Buka Malam', 'Murah Meriah', 'Halal'],
                'gallery' => ['/images/spots/spot_342_kopi_wedangan_gula_jawa_gayamsari_1.webp', '/images/spots/spot_342_kopi_wedangan_gula_jawa_gayamsari_2.webp'],
            ],
        ];
    }
}
