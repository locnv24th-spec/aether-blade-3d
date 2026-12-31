// Aether Blade 3D v7 — 8 Pure Genshin/WuWa-Style Anime Heroes (8 Distinct Elements, Weapons & Colossal Bursts!)
// Balanced for thrilling, crisp, zero-stutter 1v1 PvP duels & 10-Floor AI Ascension Tower

export const ELEMENTS = {
  pyro: {
    id: 'pyro', label: 'HỎA', hex: '#ff5733', lightHex: '#ffc266', darkHex: '#8c1a11',
    color: 0xff5733, glow: 0xffaa3b, skyTop: 0x3b0b12, skyMid: 0xb82e1c, skyHorizon: 0xff9a44
  },
  electro: {
    id: 'electro', label: 'LÔI', hex: '#b366ff', lightHex: '#e6c2ff', darkHex: '#37126e',
    color: 0xa855ff, glow: 0xd99cff, skyTop: 0x120829, skyMid: 0x4c1d85, skyHorizon: 0xb878ff
  },
  cryo: {
    id: 'cryo', label: 'BĂNG', hex: '#4ee6ff', lightHex: '#d4faff', darkHex: '#105478',
    color: 0x42ddff, glow: 0xaef6ff, skyTop: 0x0b254a, skyMid: 0x267cb8, skyHorizon: 0xc2f6ff
  },
  anemo: {
    id: 'anemo', label: 'PHONG', hex: '#36f0b0', lightHex: '#baffea', darkHex: '#0b5e4c',
    color: 0x2ee8a8, glow: 0x80ffda, skyTop: 0x072e30, skyMid: 0x16806e, skyHorizon: 0x99ffe0
  },
  void: {
    id: 'void', label: 'ÁM', hex: '#e02460', lightHex: '#ff8cb0', darkHex: '#36081c',
    color: 0xd91c5c, glow: 0xff5e94, skyTop: 0x12030c, skyMid: 0x5c0c2e, skyHorizon: 0xd43b70
  },
  light: {
    id: 'light', label: 'QUANG', hex: '#ffcb3d', lightHex: '#fff3ad', darkHex: '#7a5408',
    color: 0xffc633, glow: 0xfff099, skyTop: 0x241c09, skyMid: 0x8f6b18, skyHorizon: 0xffe07d
  },
  geo: {
    id: 'geo', label: 'NHAM', hex: '#f0932b', lightHex: '#ffd891', darkHex: '#6e3a08',
    color: 0xeb8c23, glow: 0xffc45e, skyTop: 0x261507, skyMid: 0x8a4c14, skyHorizon: 0xf7b954
  },
  blood: {
    id: 'blood', label: 'HUYẾT', hex: '#eb1c3a', lightHex: '#ff8093', darkHex: '#4f0612',
    color: 0xe31736, glow: 0xff5c77, skyTop: 0x1a0308, skyMid: 0x730a1e, skyHorizon: 0xe03452
  }
};

export const HEROES = {
  kael: {
    id: 'kael', name: 'Kael', title: 'Xích Diệm Đại Kiếm Sĩ', element: 'pyro', gender: 'male',
    weaponType: 'greatsword', weaponName: 'Trọng Kiếm Liệt Dương',
    archetype: 'Cận chiến hạng nặng · Sát thương diện rộng & Khiên Hỏa',
    description: 'Kiếm sĩ Hỏa hệ phong cách Diluc — đòn Trọng Kiếm gọn lực, đập nứt địa chấn dung nham và giáng Cự Kiếm Mặt Trời 14m.',
    stats: {
      maxHp: 3950, atk: 205, moveSpeed: 7.6, jumpPower: 11.8, attackRange: 3.9, rangedBasic: false, lifesteal: 0.10,
      comboCadence: [0.30, 0.32, 0.34, 0.42], comboMult: [0.84, 0.96, 1.12, 1.42]
    },
    palette: {
      hair: 0xb81f24, hairAccent: 0xff7033, eyes: '#ff4929', skin: 0xffe2ca,
      outfitPrimary: 0x1f1d2b, outfitSecondary: 0xa61f28, shirt: 0xf7f1e6, trim: 0xf5c862, cape: 0x8a151f,
      weaponPrimary: 0x26202e, weaponGlow: 0xff6229
    },
    avatarTitle: 'Thiên Hỏa Cự Kiếm',
    skills: [
      { key: 'U', slot: 0, id: 'flame_chain', name: 'Hỏa Ảnh Liên Trảm', short: 'Hỏa Ấn', desc: 'Lướt chém chữ X tích Hỏa Ấn (tối đa 3). Đủ 3 Ấn kích hoạt Ảnh Ảo Hỏa chém đòn thứ 2!', cd: 7.0, energyGain: 19, dmgMult: 1.62, range: 6.2, dashDist: 5.4, castTime: 0.32, type: 'pyro_cross_rush', stun: 0.30, knockback: 2.2 },
      { key: 'I', slot: 1, id: 'solar_fissure', name: 'Nhật Luân Phá Địa', short: 'Địa Chấn', desc: 'Bổ Trọng Kiếm tạo khe nứt dung nham kích nổ 3 cột lửa liên hoàn phía trước mặt.', cd: 10.0, energyGain: 23, dmgMult: 2.02, range: 9.2, radius: 3.2, castTime: 0.38, type: 'pyro_fissure', stun: 0.56, knockback: 3.8 },
      { key: 'O', slot: 2, id: 'blazing_aegis', name: 'Hỏa Giáp Càn Khôn', short: 'Khiên Hỏa', desc: 'Bộc phát vòng sóng lửa đẩy lùi địch gần, nhận Khiên Hỏa 15% HP và hồi 6% HP.', cd: 12.0, energyGain: 18, dmgMult: 1.32, range: 5.4, radius: 5.4, castTime: 0.28, type: 'pyro_aegis', shieldPct: 0.15, healPct: 0.06, stun: 0.36, knockback: 4.8 },
      { key: 'R', slot: 3, id: 'dawn_phoenix', name: 'Thiên Hỏa Cự Kiếm', short: 'CỰ KIẾM', desc: 'Triệu hồi Cự Kiếm Mặt Trời 14m giáng từ trời tạo Vùng Dung Nham 6s + cường hóa Sóng Lửa 10s!', cd: 22.0, energyCost: 100, dmgMult: 3.35, range: 18.0, radius: 4.8, castTime: 0.88, type: 'burst_phoenix_flight', buffDuration: 10.0, stun: 0.85, knockback: 5.5 }
    ]
  },

  raijin: {
    id: 'raijin', name: 'Raijin', title: 'Lôi Ảnh Song Đao Khách', element: 'electro', gender: 'male',
    weaponType: 'dualblades', weaponName: 'Song Đao Tử Điện',
    archetype: 'Sát thủ siêu cơ động · Chém liên thanh & Ngưng Đọng',
    description: 'Kiếm khách Song Đao Lôi hệ tốc độ tia chớp — để lại Phân Thân Sét, múa Song Đao thanh thoát và Ngưng Đọng Thời Gian rạch 24 nhát kiếm.',
    stats: {
      maxHp: 3550, atk: 202, moveSpeed: 8.4, jumpPower: 12.2, attackRange: 3.55, rangedBasic: false, lifesteal: 0.10,
      comboCadence: [0.24, 0.26, 0.28, 0.35], comboMult: [0.76, 0.88, 1.04, 1.32]
    },
    palette: {
      hair: 0xe8e8f8, hairAccent: 0xb675ff, eyes: '#c27aff', skin: 0xffe8d6,
      outfitPrimary: 0x191530, outfitSecondary: 0x5d2ba6, shirt: 0x2c224d, trim: 0x7ef2ff, cape: 0x3b1875,
      weaponPrimary: 0x1d1638, weaponGlow: 0xc66eff
    },
    avatarTitle: 'Ảo Ảnh Lôi Trảm',
    skills: [
      { key: 'U', slot: 0, id: 'stiletto_blink', name: 'Lôi Ấn Phân Thân', short: 'Phân Thân', desc: 'Để lại Phân Thân Sét (4.5s) tự chém đồng bộ, dịch chuyển tới mục tiêu chém chữ X!', cd: 7.0, energyGain: 19, dmgMult: 1.56, range: 10.5, dashDist: 8.5, castTime: 0.26, type: 'electro_stiletto_blink', stun: 0.34, knockback: 1.8 },
      { key: 'I', slot: 1, id: 'stormblade_flurry', name: 'Tử Điện Loạn Vũ', short: 'Loạn Trảm', desc: 'Xoay lốc Song Đao lao tới chém 5 nhát sét tím sắc bén liên tiếp xung quanh thân.', cd: 10.0, energyGain: 23, dmgMult: 1.94, range: 5.6, radius: 5.0, castTime: 0.34, type: 'electro_flurry', stun: 0.55, knockback: 2.8 },
      { key: 'O', slot: 2, id: 'thunder_prison', name: 'Lôi Tỏa Không Gian', short: 'Lôi Trận', desc: 'Triệu hồi Ấn Trận sét khóa vị trí địch từ xa rồi giáng 3 tia lôi đình làm choáng.', cd: 12.0, energyGain: 21, dmgMult: 1.78, range: 13.5, radius: 3.4, castTime: 0.32, type: 'electro_prison', stun: 0.72, knockback: 2.0 },
      { key: 'R', slot: 3, id: 'starward_cuts', name: 'Ảo Ảnh Lôi Trảm', short: 'ẢO ẢNH', desc: 'Biến mất không thể bị chọn mục tiêu (kiểu Murad), hóa 5 phân thân chớp nhoáng lướt chém 5 góc tạo Ngôi Sao Lôi Điện rồi kích nổ trung tâm!', cd: 22.0, energyCost: 100, dmgMult: 3.45, range: 13.0, radius: 7.5, castTime: 1.30, type: 'burst_murad_phantom', buffDuration: 8.0, stun: 0.85, knockback: 4.5 }
    ]
  },

  selene: {
    id: 'selene', name: 'Selene', title: 'Hàn Băng Thần Tiễn', element: 'cryo', gender: 'female',
    weaponType: 'bow', weaponName: 'Nguyệt Cung Hàn Băng',
    archetype: 'Xạ thủ Cung Băng · Kiểm soát cự ly & Đóng Băng',
    description: 'Cung thủ Băng hệ phong cách Ganyu — bắn chuỗi tên băng thanh thoát, lộn thả Hoa Băng, bắn Laser Pha Lê và Tuyệt Đối Linh Độ.',
    stats: {
      maxHp: 3500, atk: 200, moveSpeed: 7.8, jumpPower: 11.8, attackRange: 13.2, rangedBasic: true, lifesteal: 0.07,
      comboCadence: [0.28, 0.30, 0.32, 0.38], comboMult: [0.76, 0.88, 1.02, 1.34]
    },
    palette: {
      hair: 0xdff5ff, hairAccent: 0x57dbff, eyes: '#38d3ff', skin: 0xfff0e6,
      outfitPrimary: 0xf2fbff, outfitSecondary: 0x1d6eb8, shirt: 0xdaf4ff, trim: 0x8ef5ff, cape: 0x2e8bd9,
      weaponPrimary: 0x8eeeff, weaponGlow: 0x59ecff
    },
    avatarTitle: 'Tuyệt Đối Linh Độ',
    skills: [
      { key: 'U', slot: 0, id: 'frost_lotus_backstep', name: 'Băng Liên Lùi Bước', short: 'Hoa Băng', desc: 'Lộn ngược giữ cự ly an toàn, để lại Đóa Hoa Băng 3D nổ tung đóng băng kẻ áp sát.', cd: 7.0, energyGain: 19, dmgMult: 1.54, range: 5.4, radius: 4.5, castTime: 0.28, type: 'cryo_lotus_backstep', stun: 0.65, knockback: 4.4 },
      { key: 'I', slot: 1, id: 'glacial_rain', name: 'Mưa Tên Sương Giá', short: 'Mưa Tên', desc: 'Mở vòng ma pháp Băng trên không trút mưa tên pha lê xuống khu vực mục tiêu.', cd: 10.0, energyGain: 23, dmgMult: 1.92, range: 15.0, radius: 4.6, castTime: 0.35, type: 'cryo_arrow_rain', stun: 0.55, knockback: 2.2 },
      { key: 'O', slot: 2, id: 'frostflake_piercer', name: 'Hàn Tinh Quang Tiễn', short: 'Laser Băng', desc: 'Bắn Tia Laser Pha Lê kích nổ toàn bộ Tinh Thể Băng trên địch, nhận Khiên 12% & hồi 9% HP.', cd: 12.0, energyGain: 21, dmgMult: 1.84, range: 17.5, speed: 28.0, castTime: 0.34, type: 'cryo_frostflake_arrow', shieldPct: 0.12, healPct: 0.09, stun: 0.42, knockback: 3.0 },
      { key: 'R', slot: 3, id: 'celestial_hailstorm', name: 'Tuyệt Đối Linh Độ', short: 'LINH ĐỘ', desc: 'Kết Giới Bông Tuyết 14m đóng băng cứng địch 1.4s + giáng Trụ Băng 12m nổ vỡ, hồi 12% HP & Khiên 15%!', cd: 22.0, energyCost: 100, dmgMult: 3.28, range: 16.0, radius: 6.8, castTime: 0.88, type: 'burst_celestial_ice', buffDuration: 8.0, stun: 0.95, knockback: 4.4 }
    ]
  },

  sylph: {
    id: 'sylph', name: 'Sylph', title: 'Phong Long Thương Đế', element: 'anemo', gender: 'female',
    weaponType: 'spear', weaponName: 'Thanh Long Phong Thương',
    archetype: 'Bậc thầy Không Chiến & Bổ Không kiểu Xiao/Jiyan',
    description: 'Thương thủ Phong hệ siêu cơ động — xuyên gió trên không, gọi Rồng Gió hút mục tiêu và Thanh Long Hạ Phàm cuộn bão 16m.',
    stats: {
      maxHp: 3700, atk: 204, moveSpeed: 8.2, jumpPower: 14.2, attackRange: 4.05, rangedBasic: false, lifesteal: 0.10,
      comboCadence: [0.26, 0.28, 0.30, 0.38], comboMult: [0.80, 0.92, 1.08, 1.38]
    },
    palette: {
      hair: 0x164247, hairAccent: 0x3ef0b4, eyes: '#38f2b8', skin: 0xffe4ce,
      outfitPrimary: 0xf0f8f5, outfitSecondary: 0x14705d, shirt: 0x1b2930, trim: 0xf5d469, cape: 0x16967a,
      weaponPrimary: 0x125447, weaponGlow: 0x4dffbe
    },
    avatarTitle: 'Thiên Long Giáng Đỉnh',
    skills: [
      { key: 'U', slot: 0, id: 'lemniscatic_wind', name: 'Phong Luân Lưỡng Lập', short: 'Xuyên Gió', desc: 'Hóa tia gió ngọc bích đâm xuyên thẳng qua mục tiêu cực nhanh (dùng được cả trên không!).', cd: 7.0, energyGain: 19, dmgMult: 1.60, range: 7.4, dashDist: 7.0, castTime: 0.26, allowAir: true, type: 'anemo_wind_lunge', stun: 0.32, knockback: 2.0 },
      { key: 'I', slot: 1, id: 'tempest_eye', name: 'Thanh Long Toàn Phong', short: 'Rồng Gió', desc: 'Triệu hồi Rồng Xanh 3D uốn lượn + mắt bão hút đối thủ về tâm và hất tung lên không trung.', cd: 10.0, energyGain: 23, dmgMult: 1.84, range: 9.0, radius: 5.0, castTime: 0.33, type: 'anemo_vortex_pull', stun: 0.65, knockback: -2.6 },
      { key: 'O', slot: 2, id: 'skyward_vault', name: 'Đằng Vân Bổ Thiên', short: 'Nhảy Bổ', desc: 'Đạp gió bật nhảy cực cao — nhấn Đánh ngay trên không để Bổ Không dựng rừng thương ngọc bích!', cd: 12.0, energyGain: 20, dmgMult: 1.50, range: 5.0, radius: 4.4, castTime: 0.24, type: 'anemo_sky_vault', shieldPct: 0.12, healPct: 0.06, stun: 0.38, knockback: 3.4 },
      { key: 'R', slot: 3, id: 'jade_dragon_descent', name: 'Thiên Long Giáng Đỉnh', short: 'GIÁNG ĐỈNH', desc: 'Vẽ Đại Pháp Trận 18m dưới sàn, bay vút lên cao 14m rồi lao đập xuống làm vỡ mặt đất và hất tung đối thủ lên tận trời!', cd: 22.0, energyCost: 100, dmgMult: 3.38, range: 14.0, radius: 11.5, castTime: 1.05, type: 'burst_sky_circle_slam', buffDuration: 8.0, stun: 1.10, knockback: 3.2 }
    ]
  },

  // ==================== 4 BRAND-NEW ORIGINAL ANIME HEROES (v7!) ====================
  kuro: {
    id: 'kuro', name: 'Kuro', title: 'Hư Không Thái Đao Sĩ', element: 'void', gender: 'male',
    weaponType: 'odachi', weaponName: 'Thái Đao Đoạn Giới',
    archetype: 'Kiếm Sĩ Iaido Hư Không · Rút Kiếm Cực Nhanh & Chém Đôi Chiến Trường',
    description: 'Kiếm sĩ Thái Đao phong cách Acheron × Vergil — rút kiếm Cư Hợp nhanh như chớp, phóng kiếm khí đỏ đen và chém đôi không gian bằng Cự Đao Hư Không 18m!',
    stats: {
      maxHp: 3750, atk: 212, moveSpeed: 8.3, jumpPower: 12.0, attackRange: 4.2, rangedBasic: false, lifesteal: 0.11,
      comboCadence: [0.25, 0.26, 0.29, 0.36], comboMult: [0.80, 0.92, 1.10, 1.45]
    },
    palette: {
      hair: 0x1a1426, hairAccent: 0xff3b78, eyes: '#ff3b78', skin: 0xffe4d6,
      outfitPrimary: 0x161221, outfitSecondary: 0x7a0f34, shirt: 0x261c33, trim: 0xff5e94, cape: 0x3b091c,
      weaponPrimary: 0x140e1c, weaponGlow: 0xff2e74
    },
    avatarTitle: 'Hư Không Susanoo Trảm',
    skills: [
      { key: 'U', slot: 0, id: 'void_iaido', name: 'Cư Hợp Thiểm Trảm', short: 'Cư Hợp', desc: 'Rút Thái Đao lướt xuyên qua mục tiêu trong nháy mắt để lại vệt chém Hư Không đỏ thẫm!', cd: 7.0, energyGain: 20, dmgMult: 1.68, range: 9.5, dashDist: 8.6, castTime: 0.26, type: 'void_iaido_dash', stun: 0.34, knockback: 2.0 },
      { key: 'I', slot: 1, id: 'void_wave', name: 'Huyết Ảnh Kiếm Khí', short: 'Sóng Kiếm', desc: 'Vung Thái Đao phóng 2 làn Sóng Kiếm Vây Cá Mập lướt sát mặt đất cắt xuyên 16m phía trước.', cd: 10.0, energyGain: 23, dmgMult: 1.96, range: 16.0, speed: 28.0, castTime: 0.32, type: 'void_crescent_wave', stun: 0.45, knockback: 3.0 },
      { key: 'O', slot: 2, id: 'void_counter', name: 'Vô Hình Phản Trảm', short: 'Phản Trảm', desc: 'Bật kết giới Hư Không nhận Khiên 16% HP, hồi 6% HP và nổ sóng kiếm đẩy lùi kẻ áp sát.', cd: 12.0, energyGain: 19, dmgMult: 1.48, range: 5.8, radius: 5.8, castTime: 0.26, type: 'void_counter_stance', shieldPct: 0.16, healPct: 0.06, stun: 0.48, knockback: 4.5 },
      { key: 'R', slot: 3, id: 'void_cleave', name: 'Xé Rách Hư Không', short: 'XÉ KHÔNG', desc: 'Chém 1 nhát xé rách không gian 16m — Cánh Tay Susanoo khổng lồ cầm Đại Kiếm 18m thò ra từ vết xé quét ngang toàn đấu trường!', cd: 22.0, energyCost: 100, dmgMult: 3.50, range: 20.0, radius: 11.0, castTime: 1.00, type: 'burst_rift_susanoo', buffDuration: 8.0, stun: 1.00, knockback: 6.2 }
    ]
  },

  aurelia: {
    id: 'aurelia', name: 'Aurelia', title: 'Thiên Quang Ngự Kiếm Sư', element: 'light', gender: 'female',
    weaponType: 'spiritswords', weaponName: 'Lục Hợp Phi Kiếm',
    archetype: 'Ngự Kiếm Sư Tầm Trung · 6 Phi Kiếm Bay Quanh Người & Vạn Kiếm Quy Tông',
    description: 'Kiếm tiên điều khiển 6 thanh Phi Kiếm Quang hệ lơ lửng sau lưng — đánh thường phóng kiếm bay siêu mượt, giam địch bằng Kiếm Trận và gọi Vạn Kiếm Quy Tông 20m!',
    stats: {
      maxHp: 3580, atk: 204, moveSpeed: 7.9, jumpPower: 12.0, attackRange: 13.5, rangedBasic: true, lifesteal: 0.07,
      comboCadence: [0.25, 0.27, 0.29, 0.36], comboMult: [0.76, 0.88, 1.04, 1.36]
    },
    palette: {
      hair: 0xf4f7ff, hairAccent: 0xffd54f, eyes: '#ffcb3d', skin: 0xfff0e6,
      outfitPrimary: 0xf5f8ff, outfitSecondary: 0xd99b1e, shirt: 0xffffff, trim: 0xffe066, cape: 0xe6b83c,
      weaponPrimary: 0xfff4cc, weaponGlow: 0xffcc33
    },
    avatarTitle: 'Vạn Kiếm Quy Tông',
    skills: [
      { key: 'U', slot: 0, id: 'light_volley', name: 'Lưu Quang Kiếm Trận', short: '6 Phi Kiếm', desc: 'Phóng đồng loạt 6 thanh Phi Kiếm ánh sáng truy đuổi đâm thẳng vào mục tiêu!', cd: 7.0, energyGain: 20, dmgMult: 1.64, range: 16.5, speed: 30.0, castTime: 0.28, type: 'light_homing_swords', stun: 0.36, knockback: 2.2 },
      { key: 'I', slot: 1, id: 'light_cage', name: 'Thiên Kiếm Trói Hồn', short: 'Kiếm Giam', desc: 'Giáng 8 thanh Quang Kiếm vây tròn khóa cứng vị trí địch từ xa rồi phát nổ ánh sáng.', cd: 10.0, energyGain: 23, dmgMult: 1.94, range: 15.0, radius: 4.8, castTime: 0.34, type: 'light_sword_cage', stun: 0.72, knockback: 1.8 },
      { key: 'O', slot: 2, id: 'light_aegis', name: 'Hộ Thân Kiếm Vực', short: 'Kiếm Vực', desc: 'Xoay tròn 6 Phi Kiếm tạo lá chắn 15% HP, hồi 9% HP và đẩy văng kẻ tiếp cận.', cd: 12.0, energyGain: 18, dmgMult: 1.38, range: 5.6, radius: 5.6, castTime: 0.26, type: 'light_blade_aegis', shieldPct: 0.15, healPct: 0.09, stun: 0.38, knockback: 4.8 },
      { key: 'R', slot: 3, id: 'myriad_swords', name: 'Vạn Kiếm Quy Tông', short: 'VẠN KIẾM', desc: 'Mở Pháp Trận Hoàng Kim 20m trên trời trút 36 thanh Cự Kiếm Ánh Sáng nát mặt đất!', cd: 22.0, energyCost: 100, dmgMult: 3.38, range: 17.5, radius: 8.5, castTime: 0.88, type: 'burst_myriad_swords', buffDuration: 8.0, stun: 0.90, knockback: 4.6 }
    ]
  },

  atlas: {
    id: 'atlas', name: 'Atlas', title: 'Cự Thạch Quyền Sư', element: 'geo', gender: 'female',
    weaponType: 'gauntlets', weaponName: 'Cự Thạch Thiết Quyền',
    archetype: 'Đấu Sĩ Quyền Pháp Siêu Tốc · Phá Giáp & Khiên Nham Cực Trâu',
    description: 'Quyền sư hệ Nham phong cách Jianxin × Vi — tung liên hoàn quyền tốc độ cực nhanh, đấm vỡ khiên địch và triệu hồi Thiên Thạch 12m giáng thế!',
    stats: {
      maxHp: 4250, atk: 206, moveSpeed: 7.9, jumpPower: 11.8, attackRange: 3.35, rangedBasic: false, lifesteal: 0.08,
      comboCadence: [0.22, 0.24, 0.26, 0.34], comboMult: [0.78, 0.90, 1.06, 1.44]
    },
    palette: {
      hair: 0x3b2a1c, hairAccent: 0xf7b954, eyes: '#ffba42', skin: 0xf5d6bc,
      outfitPrimary: 0x26211e, outfitSecondary: 0xa66316, shirt: 0x3d332c, trim: 0xffd266, cape: 0x7a4710,
      weaponPrimary: 0x3b2c1e, weaponGlow: 0xffaa2b
    },
    avatarTitle: 'Địa Liệt Nham Trụ',
    skills: [
      { key: 'U', slot: 0, id: 'geo_punch', name: 'Băng Sơn Xung Quyền', short: 'Xung Quyền', desc: 'Lao thẳng tung cú đấm tên lửa Nham Thạch phá tan Khiên đối thủ và gây choáng!', cd: 7.0, energyGain: 20, dmgMult: 1.70, range: 7.5, dashDist: 6.8, castTime: 0.28, type: 'geo_breaker_punch', stun: 0.45, knockback: 4.2 },
      { key: 'I', slot: 1, id: 'geo_barrage', name: 'Địa Liệt Liên Quyền', short: 'Liên Quyền', desc: 'Nện 6 cú quyền siêu tốc rồi giậm chân tạo vòng chấn động Nham Thạch hất tung địch.', cd: 10.0, energyGain: 24, dmgMult: 2.04, range: 5.5, radius: 5.4, castTime: 0.36, type: 'geo_quake_barrage', stun: 0.62, knockback: 3.8 },
      { key: 'O', slot: 2, id: 'geo_armor', name: 'Bất Hoại Nham Giáp', short: 'Nham Giáp', desc: 'Bọc giáp Nham Thạch siêu bền nhận Khiên 24% HP, hồi 7% HP và miễn choáng 2.5s!', cd: 12.0, energyGain: 18, dmgMult: 1.25, range: 5.0, radius: 5.0, castTime: 0.26, type: 'geo_jade_armor', shieldPct: 0.24, healPct: 0.07, stun: 0.34, knockback: 4.2 },
      { key: 'R', slot: 3, id: 'planet_befall', name: 'Địa Liệt Nham Trụ', short: 'ĐỊA HÌNH', desc: 'Đập vỡ mặt đất làm 7 Khối Nham Thạch khổng lồ nhô lên ngẫu nhiên khắp đấu trường chặn đường & chặn đạn trong 8s + Hóa Đá địch!', cd: 22.0, energyCost: 100, dmgMult: 3.40, range: 16.0, radius: 10.5, castTime: 0.90, type: 'burst_terrain_pillars', buffDuration: 8.5, stun: 1.35, knockback: 4.8 }
    ]
  },

  nyx: {
    id: 'nyx', name: 'Nyx', title: 'Huyết Nguyệt Tử Thần', element: 'blood', gender: 'female',
    weaponType: 'scythe', weaponName: 'Huyết Nguyệt Liêm',
    archetype: 'Sát Thủ Lưỡi Hái · Hút Máu Bền Bỉ & Hóa Bóng Ma Né Đòn',
    description: 'Tử Thần cầm Lưỡi Hái Huyết Nguyệt — chém vòng cung rộng hút sinh lực từ địch, hóa sương máu né đòn và triệu hồi Trăng Đỏ 18m phán xét chiến trường!',
    stats: {
      maxHp: 3650, atk: 208, moveSpeed: 8.2, jumpPower: 12.2, attackRange: 4.35, rangedBasic: false, lifesteal: 0.16,
      comboCadence: [0.27, 0.29, 0.31, 0.39], comboMult: [0.80, 0.92, 1.08, 1.40]
    },
    palette: {
      hair: 0x1a0b12, hairAccent: 0xff3658, eyes: '#ff2e52', skin: 0xfff0ec,
      outfitPrimary: 0x170910, outfitSecondary: 0x99112b, shirt: 0x260c18, trim: 0xff5c77, cape: 0x6b081b,
      weaponPrimary: 0x1f0a12, weaponGlow: 0xff294d
    },
    avatarTitle: 'Huyết Nguyệt Phán Xét',
    skills: [
      { key: 'U', slot: 0, id: 'blood_dash', name: 'Huyết Ảnh Xuyên Tâm', short: 'Huyết Lướt', desc: 'Hóa sương đỏ lướt xuyên qua mục tiêu chém chí mạng và Hút Máu hồi 6% HP!', cd: 7.0, energyGain: 19, dmgMult: 1.62, range: 8.8, dashDist: 7.8, castTime: 0.26, type: 'blood_phantom_dash', lifestealPct: 0.06, stun: 0.34, knockback: 2.0 },
      { key: 'I', slot: 1, id: 'blood_spin', name: 'Huyết Nguyệt Toàn Trảm', short: 'Liêm Xoáy', desc: 'Quét Lưỡi Hái 360° kéo địch lại gần, gây sát thương lớn và Hút Máu 8% HP!', cd: 10.0, energyGain: 23, dmgMult: 1.96, range: 6.2, radius: 6.0, castTime: 0.34, type: 'blood_reaper_spin', lifestealPct: 0.08, stun: 0.56, knockback: -2.2 },
      { key: 'O', slot: 2, id: 'blood_mist', name: 'U Linh Huyễn Bộ', short: 'Sương Máu', desc: 'Hóa sương máu bất khả xâm phạm 0.9s, nhận Khiên 14% HP và hồi 7% HP!', cd: 12.0, energyGain: 18, dmgMult: 1.38, range: 5.5, radius: 5.5, castTime: 0.24, type: 'blood_mist_veil', shieldPct: 0.14, healPct: 0.07, stun: 0.35, knockback: 4.0 },
      { key: 'R', slot: 3, id: 'blood_moon', name: 'Huyết Nguyệt Phán Xét', short: 'TRĂNG ĐỎ', desc: 'Nâng Trăng Đỏ Khổng Lồ 18m trên trời, quét Đại Lưỡi Hái 16m xuyên chiến trường và Hút Máu 18% HP!', cd: 22.0, energyCost: 100, dmgMult: 3.42, range: 16.5, radius: 9.0, castTime: 0.90, type: 'burst_blood_moon', lifestealPct: 0.18, buffDuration: 8.0, stun: 0.92, knockback: 5.0 }
    ]
  }
};

export const HERO_LIST = ['kael', 'raijin', 'selene', 'sylph', 'kuro', 'aurelia', 'atlas', 'nyx'];

// 10-Floor AI Ascension Tower Challenge (Leo Tháp 3D!)
export const TOWER_FLOORS = [
  { floor: 1, oppHero: 'kael', title: 'Tầng 1 · Cổng Lửa Mondstadt', mapId: 'mondstadt', diff: 'easy', hpMult: 0.90, atkMult: 0.85 },
  { floor: 2, oppHero: 'selene', title: 'Tầng 2 · Rừng Tuyết Sương Giá', mapId: 'snowpeak', diff: 'easy', hpMult: 0.96, atkMult: 0.92 },
  { floor: 3, oppHero: 'sylph', title: 'Tầng 3 · Thảo Nguyên Thanh Long', mapId: 'mondstadt', diff: 'normal', hpMult: 1.02, atkMult: 0.98 },
  { floor: 4, oppHero: 'raijin', title: 'Tầng 4 · Đền Lôi Ánh Trăng', mapId: 'moonlit', diff: 'normal', hpMult: 1.08, atkMult: 1.04 },
  { floor: 5, oppHero: 'atlas', title: 'Tầng 5 · Đài Nham Hoàng Long', mapId: 'huanglong', diff: 'normal', hpMult: 1.16, atkMult: 1.08 },
  { floor: 6, oppHero: 'aurelia', title: 'Tầng 6 · Điện Vạn Kiếm Tuyết Sơn', mapId: 'snowpeak', diff: 'hard', hpMult: 1.22, atkMult: 1.14 },
  { floor: 7, oppHero: 'nyx', title: 'Tầng 7 · Huyết Nguyệt Đêm Trăng', mapId: 'moonlit', diff: 'hard', hpMult: 1.28, atkMult: 1.18 },
  { floor: 8, oppHero: 'kuro', title: 'Tầng 8 · Vết Nứt Hư Không', mapId: 'huanglong', diff: 'hard', hpMult: 1.35, atkMult: 1.22 },
  { floor: 9, oppHero: 'raijin', title: 'Tầng 9 · Lôi Đế Tối Thượng', mapId: 'moonlit', diff: 'insane', hpMult: 1.44, atkMult: 1.28 },
  { floor: 10, oppHero: 'kuro', title: 'Tầng 10 · Đỉnh Hư Không Kiếm Đế', mapId: 'snowpeak', diff: 'insane', hpMult: 1.58, atkMult: 1.35 }
];
