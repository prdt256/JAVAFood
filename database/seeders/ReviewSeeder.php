<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;

class ReviewSeeder extends Seeder
{
    public function run(): void
    {
        $users = DB::table('users')->where('role', 'user')->pluck('id')->toArray();
        $merchants = DB::table('users')->where('role', 'merchant')->pluck('id')->toArray();
        $spots = DB::table('culinary_spots')->pluck('id')->toArray();

        // Assign sample ownership so Merchant accounts have active shops right away
        if (!empty($merchants) && count($spots) >= 5) {
            DB::table('culinary_spots')->whereIn('id', [$spots[0], $spots[2], $spots[4]])->update(['owner_id' => $merchants[0]]);
            if (isset($merchants[1])) {
                DB::table('culinary_spots')->whereIn('id', [$spots[1], $spots[3]])->update(['owner_id' => $merchants[1]]);
            }
        }

        $reviews = [
            // Lumpia Gang Lombok (spot 1)
            [
                'user_id' => $users[0] ?? 4,
                'spot_id' => $spots[0] ?? 1,
                'rating' => 5,
                'comment' => 'Lumpia terenak yang pernah saya coba! Kulitnya renyah, isinya melimpah. Wajib coba kalau ke Semarang.',
                'owner_reply' => 'Matur nuwun sanget Kak Budi sudah mampir ke Lumpia Gang Lombok! Ditunggu kedatangannya kembali bersama keluarga ya 🙏',
                'owner_replied_at' => now()->subDays(2),
                'is_verified' => true,
            ],
            ['user_id' => $users[1] ?? 5, 'spot_id' => $spots[0] ?? 1, 'rating' => 4, 'comment' => 'Rasanya otentik banget, tapi antrinya lumayan panjang di akhir pekan.', 'owner_reply' => null, 'owner_replied_at' => null, 'is_verified' => true],
            ['user_id' => $users[2] ?? 6, 'spot_id' => $spots[0] ?? 1, 'rating' => 5, 'comment' => 'Sudah turun temurun sejak nenek saya! Rasa tidak pernah berubah, tetap juara.', 'owner_reply' => null, 'owner_replied_at' => null, 'is_verified' => true],

            // Bandeng Presto (spot 2)
            [
                'user_id' => $users[0] ?? 4,
                'spot_id' => $spots[1] ?? 2,
                'rating' => 4,
                'comment' => 'Bandeng prestonya empuk dan gurih. Cocok untuk oleh-oleh. Packaging rapi.',
                'owner_reply' => 'Terima kasih Kak atas ulasannya! Sekarang kami juga menyediakan kemasan besek bambu vacuum tahan 48 jam untuk luar kota.',
                'owner_replied_at' => now()->subDays(5),
                'is_verified' => true,
            ],
            ['user_id' => $users[3] ?? 7, 'spot_id' => $spots[1] ?? 2, 'rating' => 5, 'comment' => 'Beli untuk keluarga besar di Jakarta, semua suka! Harga sangat bersahabat.', 'owner_reply' => null, 'owner_replied_at' => null, 'is_verified' => true],

            // Tahu Gimbal (spot 3)
            ['user_id' => $users[1] ?? 5, 'spot_id' => $spots[2] ?? 3, 'rating' => 5, 'comment' => 'Tahu gimbalnya mantap! Bumbu kacangnya pas, udangnya segar. Porsi besar.', 'owner_reply' => null, 'owner_replied_at' => null, 'is_verified' => true],
            ['user_id' => $users[4] ?? 8, 'spot_id' => $spots[2] ?? 3, 'rating' => 4, 'comment' => 'Tempatnya sederhana tapi rasanya luar biasa. Harga sangat terjangkau.', 'owner_reply' => null, 'owner_replied_at' => null, 'is_verified' => true],
            ['user_id' => $users[2] ?? 6, 'spot_id' => $spots[2] ?? 3, 'rating' => 3, 'comment' => 'Rasanya oke tapi hari itu kurang fresh udangnya. Mungkin kurang beruntung.', 'owner_reply' => null, 'owner_replied_at' => null, 'is_verified' => false],

            // Wingko Babat (spot 4)
            ['user_id' => $users[3] ?? 7, 'spot_id' => $spots[3] ?? 4, 'rating' => 4, 'comment' => 'Wingko babatnya legit! Rasa kelapa dan gula merahnya pas. Cocok buat oleh-oleh.', 'owner_reply' => null, 'owner_replied_at' => null, 'is_verified' => true],
            ['user_id' => $users[0] ?? 4, 'spot_id' => $spots[3] ?? 4, 'rating' => 5, 'comment' => 'Classic Semarang! Beli langsung di dekat Stasiun Tawang, masih hangat. Mantap!', 'owner_reply' => null, 'owner_replied_at' => null, 'is_verified' => true],

            // Seafood Pak Sangklak (spot 5)
            ['user_id' => $users[4] ?? 8, 'spot_id' => $spots[4] ?? 5, 'rating' => 5, 'comment' => 'View lautnya keren plus seafoodnya segar banget! Kepiting sausnya juara.', 'owner_reply' => null, 'owner_replied_at' => null, 'is_verified' => true],
            ['user_id' => $users[1] ?? 5, 'spot_id' => $spots[4] ?? 5, 'rating' => 4, 'comment' => 'Tempatnya luas dan bersih. Ikan bakarnya enak, sambalnya nampol. Recommended!', 'owner_reply' => null, 'owner_replied_at' => null, 'is_verified' => true],
            ['user_id' => $users[2] ?? 6, 'spot_id' => $spots[4] ?? 5, 'rating' => 4, 'comment' => 'Agak jauh dari pusat kota tapi worth it. Sunset dinner di sini romantis banget.', 'owner_reply' => null, 'owner_replied_at' => null, 'is_verified' => true],
        ];

        foreach ($reviews as $review) {
            DB::table('reviews')->insert(array_merge($review, [
                'created_at' => now()->subDays(rand(1, 90)),
                'updated_at' => now(),
            ]));
        }
    }
}
