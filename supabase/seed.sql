-- 722 MARKET boshlang‘ich ma’lumotlar (schema.sql'dan keyin ishga tushiring).
-- Kategoriyalar, sozlamalar va yetkazib berish zonalari. Hammasini adminkadan o‘zgartirish mumkin.

insert into categories (slug, name, sort_order) values
 ('mevalar','Mevalar',1),
 ('sabzavotlar','Sabzavotlar',2),
 ('gosht-mahsulotlari','Go‘sht mahsulotlari',3),
 ('tovuq-mahsulotlari','Tovuq mahsulotlari',4),
 ('baliq-mahsulotlari','Baliq mahsulotlari',5),
 ('sut-mahsulotlari','Sut mahsulotlari',6),
 ('pishloq-va-sariyog','Pishloq va sariyog‘',7),
 ('non-mahsulotlari','Non mahsulotlari',8),
 ('shirinliklar','Shirinliklar',9),
 ('ichimliklar','Ichimliklar',10),
 ('choy-va-qahva','Choy va qahva',11),
 ('makaron-va-yormalar','Makaron va yormalar',12),
 ('guruch-un-va-shakar','Guruch, un va shakar',13),
 ('yog-va-souslar','Yog‘ va souslar',14),
 ('konservalar','Konservalar',15),
 ('muzlatilgan-mahsulotlar','Muzlatilgan mahsulotlar',16),
 ('kolbasa-mahsulotlari','Kolbasa mahsulotlari',17),
 ('bolalar-oziq-ovqatlari','Bolalar oziq-ovqatlari',18),
 ('gazaklar','Gazaklar',19),
 ('ziravorlar','Ziravorlar',20),
 ('tozalash-vositalari','Tozalash vositalari',21),
 ('shaxsiy-gigiyena','Shaxsiy gigiyena',22),
 ('uy-rozgor-buyumlari','Uy-ro‘zg‘or buyumlari',23)
on conflict (slug) do nothing;

insert into settings (key, value) values
 ('store_name','722 MARKET'),
 ('phone','+998 XX XXX XX XX'),
 ('address','Xorazm viloyati, Xonqa tumani'),
 ('work_hours','Har kuni 08:00 – 23:00'),
 ('instagram',''),
 ('delivery_fee','10000'),
 ('free_delivery_from','200000'),
 ('payment_methods', E'Naqd pul\nBank kartasi'),
 ('hero_title','Yangi va sifatli mahsulotlar — eshigingizgacha'),
 ('hero_subtitle','Xonqa tumani bo‘ylab tez yetkazib berish. Har kuni yangi mahsulotlar va qulay narxlar.'),
 ('delivery_info','Buyurtmalar Xonqa tumani bo‘ylab 60–90 daqiqa ichida yetkaziladi. 200 000 so‘mdan yuqori buyurtmalarga yetkazib berish bepul.'),
 ('about','722 MARKET — Xorazm viloyati, Xonqa tumanidagi zamonaviy onlayn supermarket.')
on conflict (key) do nothing;

insert into delivery_zones (name, fee, min_order, eta) values
 ('Xonqa shahri', 10000, 30000, '45–60 daqiqa'),
 ('Xonqa tumani qishloqlari', 15000, 50000, '60–90 daqiqa')
on conflict do nothing;
