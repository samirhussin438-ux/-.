# مجلد الموديلات ثلاثية الأبعاد (GLB)

ضع ملفات `.glb` داخل هذا المجلد بالأسماء التالية ليتم تحميلها تلقائياً عبر `GLTFLoader` داخل اللعبة:

| المفتاح | مسار الملف المتوقع | الشخصية |
| --- | --- | --- |
| `player` | `public/models/player.glb` | صاحب المحل (اللاعب) |
| `woman` | `public/models/woman.glb` | زبونة (الثوب العنابي والحجاب) |
| `elder_man` | `public/models/elder_man.glb` | زبون كبير (السترة البنية والعصا) |
| `grandmother` | `public/models/grandmother.glb` | جدة متسوقة (الثوب الأسود المطرز) |
| `delivery` | `public/models/delivery.glb` | عامل توصيل |
| `young_man` | `public/models/young_man.glb` | شاب (الهودي الأخضر) |
| `supplier` | `public/models/supplier.glb` | المورد |
| `rival` | `public/models/rival.glb` | أبو العبد (المنافس) |
| `staff` | `public/models/staff.glb` | الموظف |

## أسماء الحركات (Animations) المدعومة تلقائياً
- `idle` (وقوف)
- `walk` (مشي)
- `run` (ركض)
- `sit` (جلوس)
- `talk` (تحدث)
- `interact` / `craft` (تفاعل / لفّ)

إذا لم يتوفر أي ملف أو فشل تحميله، تعرض اللعبة تلقائياً المجسم ثلاثي الأبعاد الإجرائي البديل دون أي توقف أو شاشة خطأ.
