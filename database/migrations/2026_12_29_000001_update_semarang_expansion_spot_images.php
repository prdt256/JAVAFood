<?php

use App\Models\CulinarySpot;
use App\Support\CatalogCache;
use Illuminate\Database\Migrations\Migration;

return new class extends Migration
{
    /**
     * Replace generic /images/food/*.webp placeholders on the 50 Semarang expansion spots
     * with their authentic spot-specific WebP photos, and normalize any legacy merchant .jpg URLs.
     */
    public function up(): void
    {
        $galleryMap = [
            'Nasi Ayam Bu Wido Semarang' => ['/images/spots/spot_293_nasi_ayam_bu_wido_semarang_1.webp', '/images/spots/spot_293_nasi_ayam_bu_wido_semarang_2.webp'],
            'Nasi Goreng Babat Pak Karmin Mberok' => ['/images/spots/spot_294_nasi_goreng_babat_pak_karmin_mberok_1.webp', '/images/spots/spot_294_nasi_goreng_babat_pak_karmin_mberok_2.webp'],
            'Babat Gongso Pak Taman Semarang' => ['/images/spots/spot_295_babat_gongso_pak_taman_semarang_1.webp', '/images/spots/spot_295_babat_gongso_pak_taman_semarang_2.webp'],
            'Soto Bokoran 1949 Semarang' => ['/images/spots/spot_296_soto_bokoran_1949_semarang_1.webp', '/images/spots/spot_296_soto_bokoran_1949_semarang_2.webp'],
            'Soto Ayam Pak Man Pamularsih' => ['/images/spots/spot_297_soto_ayam_pak_man_pamularsih_1.webp', '/images/spots/spot_297_soto_ayam_pak_man_pamularsih_2.webp'],
            'Soto Neon Pak Djamin Semarang' => ['/images/spots/spot_298_soto_neon_pak_djamin_semarang_1.webp', '/images/spots/spot_298_soto_neon_pak_djamin_semarang_2.webp'],
            'Warung Asem-Asem Koh Liem Semarang' => ['/images/spots/spot_299_warung_asem_asem_koh_liem_semarang_1.webp', '/images/spots/spot_299_warung_asem_asem_koh_liem_semarang_2.webp'],
            'Gulai Kambing Bustaman Pak Sabar' => ['/images/spots/spot_300_gulai_kambing_bustaman_pak_sabar_1.webp', '/images/spots/spot_300_gulai_kambing_bustaman_pak_sabar_2.webp'],
            'Kepala Manyung Bu Fat Krobokan' => ['/images/spots/spot_301_kepala_manyung_bu_fat_krobokan_1.webp', '/images/spots/spot_301_kepala_manyung_bu_fat_krobokan_2.webp'],
            'Gudeg Koyor Mbak Tum Peterongan' => ['/images/spots/spot_302_gudeg_koyor_mbak_tum_peterongan_1.webp', '/images/spots/spot_302_gudeg_koyor_mbak_tum_peterongan_2.webp'],
            'Gudeg Abimanyu Semarang' => ['/images/spots/spot_303_gudeg_abimanyu_semarang_1.webp', '/images/spots/spot_303_gudeg_abimanyu_semarang_2.webp'],
            'Bandeng Juwana Elrina Pandanaran' => ['/images/spots/spot_304_bandeng_juwana_elrina_pandanaran_1.webp', '/images/spots/spot_304_bandeng_juwana_elrina_pandanaran_2.webp'],
            'Wingko Babat Cap Kereta Api Semarang' => ['/images/spots/spot_305_wingko_babat_cap_kereta_api_semaran_1.webp', '/images/spots/spot_305_wingko_babat_cap_kereta_api_semaran_2.webp'],
            'Lumpia Mbak Lien Pemuda Semarang' => ['/images/spots/spot_306_lumpia_mbak_lien_pemuda_semarang_1.webp', '/images/spots/spot_306_lumpia_mbak_lien_pemuda_semarang_2.webp'],
            'Lumpia Mataram Semarang' => ['/images/spots/spot_307_lumpia_mataram_semarang_1.webp', '/images/spots/spot_307_lumpia_mataram_semarang_2.webp'],
            'Tahu Pong Gajah Mada Semarang' => ['/images/spots/spot_308_tahu_pong_gajah_mada_semarang_1.webp', '/images/spots/spot_308_tahu_pong_gajah_mada_semarang_2.webp'],
            'Tahu Gimbal Haji Edy Pleburan' => ['/images/spots/spot_309_tahu_gimbal_haji_edy_pleburan_1.webp', '/images/spots/spot_309_tahu_gimbal_haji_edy_pleburan_2.webp'],
            'Tahu Petis Prasojo Simpang Lima' => ['/images/spots/spot_310_tahu_petis_prasojo_simpang_lima_1.webp', '/images/spots/spot_310_tahu_petis_prasojo_simpang_lima_2.webp'],
            'Pisang Plenet Pak Yuli Pemuda' => ['/images/spots/spot_311_pisang_plenet_pak_yuli_pemuda_1.webp', '/images/spots/spot_311_pisang_plenet_pak_yuli_pemuda_2.webp'],
            'Es Puter Cong Lik KH Ahmad Dahlan' => ['/images/spots/spot_312_es_puter_cong_lik_kh_ahmad_dahlan_1.webp', '/images/spots/spot_312_es_puter_cong_lik_kh_ahmad_dahlan_2.webp'],
            'Es Pankuk Pak Yono Pecinan' => ['/images/spots/spot_313_es_pankuk_pak_yono_pecinan_1.webp', '/images/spots/spot_313_es_pankuk_pak_yono_pecinan_2.webp'],
            'Wedang Tahu Bu Kardi Pekojan' => ['/images/spots/spot_314_wedang_tahu_bu_kardi_pekojan_1.webp', '/images/spots/spot_314_wedang_tahu_bu_kardi_pekojan_2.webp'],
            'Bakmi Jowo Pak Gareng Wotgandul' => ['/images/spots/spot_315_bakmi_jowo_pak_gareng_wotgandul_1.webp', '/images/spots/spot_315_bakmi_jowo_pak_gareng_wotgandul_2.webp'],
            'Bakmi Jowo Pak Doel Noemani Semarang' => ['/images/spots/spot_316_bakmi_jowo_pak_doel_noemani_semaran_1.webp', '/images/spots/spot_316_bakmi_jowo_pak_doel_noemani_semaran_2.webp'],
            'Mie Titee Grajen Semarang' => ['/images/spots/spot_317_mie_titee_grajen_semarang_1.webp', '/images/spots/spot_317_mie_titee_grajen_semarang_2.webp'],
            'Mie Kopyok Pak Dhuwur Cabang Banyumanik' => ['/images/spots/spot_318_mie_kopyok_pak_dhuwur_cabang_banyum_1.webp', '/images/spots/spot_318_mie_kopyok_pak_dhuwur_cabang_banyum_2.webp'],
            'Sate & Gule Kambing 29 Kota Lama' => ['/images/spots/spot_319_sate_gule_kambing_29_kota_lama_1.webp', '/images/spots/spot_319_sate_gule_kambing_29_kota_lama_2.webp'],
            'Sate Kambing Pak Kempleng Banyumanik' => ['/images/spots/spot_320_sate_kambing_pak_kempleng_banyumani_1.webp', '/images/spots/spot_320_sate_kambing_pak_kempleng_banyumani_2.webp'],
            'Ayam Goreng Pak Supar Semarang' => ['/images/spots/spot_321_ayam_goreng_pak_supar_semarang_1.webp', '/images/spots/spot_321_ayam_goreng_pak_supar_semarang_2.webp'],
            'Nasi Pindang Kudus & Soto Sapi Gajah Mada' => ['/images/spots/spot_322_nasi_pindang_kudus_soto_sapi_gajah__1.webp', '/images/spots/spot_322_nasi_pindang_kudus_soto_sapi_gajah__2.webp'],
            'Nasi Ayam Bu Sami Pojok Matahari' => ['/images/spots/spot_323_nasi_ayam_bu_sami_pojok_matahari_1.webp', '/images/spots/spot_323_nasi_ayam_bu_sami_pojok_matahari_2.webp'],
            'Pecel Bu Sumo Kyai Saleh Semarang' => ['/images/spots/spot_324_pecel_bu_sumo_kyai_saleh_semarang_1.webp', '/images/spots/spot_324_pecel_bu_sumo_kyai_saleh_semarang_2.webp'],
            'Pecel Mbok Sador Simpang Lima' => ['/images/spots/spot_325_pecel_mbok_sador_simpang_lima_1.webp', '/images/spots/spot_325_pecel_mbok_sador_simpang_lima_2.webp'],
            'Bakso Mawardi Citarum Semarang' => ['/images/spots/spot_326_bakso_mawardi_citarum_semarang_1.webp', '/images/spots/spot_326_bakso_mawardi_citarum_semarang_2.webp'],
            'Bakso Doa Ibu Sompok Semarang' => ['/images/spots/spot_327_bakso_doa_ibu_sompok_semarang_1.webp', '/images/spots/spot_327_bakso_doa_ibu_sompok_semarang_2.webp'],
            'Garang Asem Sari Rasa Tembalang' => ['/images/spots/spot_328_garang_asem_sari_rasa_tembalang_1.webp', '/images/spots/spot_328_garang_asem_sari_rasa_tembalang_2.webp'],
            'Bebek Goreng Pak Thori Gunungpati' => ['/images/spots/spot_329_bebek_goreng_pak_thori_gunungpati_1.webp', '/images/spots/spot_329_bebek_goreng_pak_thori_gunungpati_2.webp'],
            'Ayam & Bebek Penyet Mas Kobis Tembalang' => ['/images/spots/spot_330_ayam_bebek_penyet_mas_kobis_tembala_1.webp', '/images/spots/spot_330_ayam_bebek_penyet_mas_kobis_tembala_2.webp'],
            'Seafood Pak Sangklak Pantai Marina' => ['/images/spots/spot_331_seafood_pak_sangklak_pantai_marina_1.webp', '/images/spots/spot_331_seafood_pak_sangklak_pantai_marina_2.webp'],
            'Warung Ikan Bakar Cianjur & Mangut Pedurungan' => ['/images/spots/spot_332_warung_ikan_bakar_cianjur_mangut_pe_1.webp', '/images/spots/spot_332_warung_ikan_bakar_cianjur_mangut_pe_2.webp'],
            'Spiegel Bar & Bistro Kota Lama' => ['/images/spots/spot_333_spiegel_bar_bistro_kota_lama_1.webp', '/images/spots/spot_333_spiegel_bar_bistro_kota_lama_2.webp'],
            'Kampung Laut Resto & Pemancingan Semarang' => ['/images/spots/spot_334_kampung_laut_resto_pemancingan_sema_1.webp', '/images/spots/spot_334_kampung_laut_resto_pemancingan_sema_2.webp'],
            'Soto Seger Mbok Giyem Ngaliyan' => ['/images/spots/spot_335_soto_seger_mbok_giyem_ngaliyan_1.webp', '/images/spots/spot_335_soto_seger_mbok_giyem_ngaliyan_2.webp'],
            'Swike Kuah & Goreng Karangturi Semarang' => ['/images/spots/spot_336_swike_kuah_goreng_karangturi_semara_1.webp', '/images/spots/spot_336_swike_kuah_goreng_karangturi_semara_2.webp'],
            'Pasar Semawis Pecinan Night Market' => ['/images/spots/spot_337_pasar_semawis_pecinan_night_market_1.webp', '/images/spots/spot_337_pasar_semawis_pecinan_night_market_2.webp'],
            'Nasi Kucing Pak Gik Gajahmada' => ['/images/spots/spot_338_nasi_kucing_pak_gik_gajahmada_1.webp', '/images/spots/spot_338_nasi_kucing_pak_gik_gajahmada_2.webp'],
            'Sate Ayam Ponorogo Pak Pono Gajahmungkur' => ['/images/spots/spot_339_sate_ayam_ponorogo_pak_pono_gajahmu_1.webp', '/images/spots/spot_339_sate_ayam_ponorogo_pak_pono_gajahmu_2.webp'],
            'Soto Ayam Mbak Lin Candisari' => ['/images/spots/spot_340_soto_ayam_mbak_lin_candisari_1.webp', '/images/spots/spot_340_soto_ayam_mbak_lin_candisari_2.webp'],
            'Warung Makan Mbah Jingkrak Mijen' => ['/images/spots/spot_341_warung_makan_mbah_jingkrak_mijen_1.webp', '/images/spots/spot_341_warung_makan_mbah_jingkrak_mijen_2.webp'],
            'Kopi & Wedangan Gula Jawa Gayamsari' => ['/images/spots/spot_342_kopi_wedangan_gula_jawa_gayamsari_1.webp', '/images/spots/spot_342_kopi_wedangan_gula_jawa_gayamsari_2.webp'],
        ];

        CulinarySpot::query()
            ->whereIn('name', array_keys($galleryMap))
            ->select(['id', 'name', 'gallery_urls', 'menu_items'])
            ->chunkById(100, function ($spots) use ($galleryMap): void {
                foreach ($spots as $spot) {
                    $newGallery = $galleryMap[$spot->name] ?? null;
                    if (! $newGallery) {
                        continue;
                    }

                    $spot->gallery_urls = $newGallery;

                    if (is_array($spot->menu_items)) {
                        $spot->menu_items = array_map(function ($item, $idx) use ($newGallery) {
                            if (is_array($item) && isset($item['image']) && is_string($item['image']) && str_starts_with($item['image'], '/images/food/')) {
                                $item['image'] = $newGallery[$idx % count($newGallery)];
                            }

                            return $item;
                        }, $spot->menu_items, array_keys($spot->menu_items));
                    }

                    $spot->saveQuietly();
                }
            });

        // Also normalize any legacy /images/merchants/*.jpg paths to .webp
        CulinarySpot::query()
            ->where('gallery_urls', 'like', '%/images/merchants/%')
            ->select(['id', 'gallery_urls', 'menu_items'])
            ->chunkById(100, function ($spots): void {
                foreach ($spots as $spot) {
                    $dirty = false;
                    if (is_array($spot->gallery_urls)) {
                        $updated = array_map(
                            fn ($u) => is_string($u) ? preg_replace('#^(/images/merchants/.+)\.jpe?g$#i', '$1.webp', $u) : $u,
                            $spot->gallery_urls
                        );
                        if ($updated !== $spot->gallery_urls) {
                            $spot->gallery_urls = $updated;
                            $dirty = true;
                        }
                    }
                    if ($dirty) {
                        $spot->saveQuietly();
                    }
                }
            });

        CatalogCache::bump();
    }

    public function down(): void
    {
        // Data enrichment migration: keeps authentic spot photos in place.
    }
};
