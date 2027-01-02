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
  },
  shrine: {
    id: 'shrine', label: 'NGUYỀN', hex: '#ff2442', lightHex: '#ff8a99', darkHex: '#33040b',
    color: 0xff1e3c, glow: 0xff6b4a, skyTop: 0x140206, skyMid: 0x6e0818, skyHorizon: 0xff4538
  },
  divine: {
    id: 'divine', label: 'THÍCH NGHI', hex: '#f7d358', lightHex: '#fff5bf', darkHex: '#47360a',
    color: 0xf5cc42, glow: 0xffe885, skyTop: 0x1c1708, skyMid: 0x6e5412, skyHorizon: 0xf5d469
  },
  plasma: {
    id: 'plasma', label: 'KHÍ', hex: '#28c7ff', lightHex: '#a8f4ff', darkHex: '#0a3a66',
    color: 0x24b8ff, glow: 0x7ef2ff, skyTop: 0x051b3d, skyMid: 0x125a9e, skyHorizon: 0x6ce8ff
  },
  uchiha: {
    id: 'uchiha', label: 'TẢ LUÂN', hex: '#a43bff', lightHex: '#e3adff', darkHex: '#240740',
    color: 0x8a2be2, glow: 0xd078ff, skyTop: 0x110321, skyMid: 0x45127a, skyHorizon: 0xa84dff
  },
  cosmos: {
    id: 'cosmos', label: 'TINH KHÔNG', hex: '#48b8ff', lightHex: '#d4fcff', darkHex: '#0b1845',
    color: 0x3b82f6, glow: 0x78f0ff, skyTop: 0x04091f, skyMid: 0x1d3a8a, skyHorizon: 0x68d4ff
  },
  infinity: {
    id: 'infinity', label: 'VÔ HẠN', hex: '#9f4dff', lightHex: '#a8e6ff', darkHex: '#150830',
    color: 0x8b3dff, glow: 0x70d8ff, skyTop: 0x050214, skyMid: 0x2a1466, skyHorizon: 0x6ecbff
  },
  cursed: {
    id: 'cursed', label: 'THỂ THUẬT', hex: '#4f86c6', lightHex: '#dceeff', darkHex: '#0d131d',
    color: 0x3b6fa8, glow: 0xcbe6ff, skyTop: 0x070b12, skyMid: 0x1b2b42, skyHorizon: 0x7aa4cf
  },
  shadow: {
    id: 'shadow', label: 'THẬP ẢNH', hex: '#3e6bff', lightHex: '#a6c8ff', darkHex: '#090e1c',
    color: 0x2a4fd6, glow: 0x70a8ff, skyTop: 0x040712, skyMid: 0x13224a, skyHorizon: 0x4b78e8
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
    passive: { id: 'pyro_shield_mark', icon: '🔥', name: 'Tâm Hỏa Bất Diệt', desc: 'Tung kỹ năng tích Hỏa Ấn (tối đa 3): đủ 3 ấn tự tạo Khiên Hỏa 10% HP và tăng +25% sát thương kỹ năng kế tiếp!' },
    skills: [
      { key: 'U', slot: 0, id: 'flame_chain', name: 'Hỏa Ảnh Liên Trảm', short: 'Hỏa Ấn', desc: 'Lướt chém chữ X + kích hoạt 2 Đòn Đánh Thường Cường Hóa Hỏa Sóng Kiếm trong 4s! Đủ 3 Hỏa Ấn gọi Ảnh Ảo chém đôi!', cd: 7.0, energyGain: 19, dmgMult: 1.48, range: 6.2, dashDist: 5.4, castTime: 0.30, type: 'pyro_cross_rush', stun: 0.30, knockback: 2.2 },
      { key: 'I', slot: 1, id: 'solar_fissure', name: 'Nhật Luân Phá Địa', short: 'Địa Chấn', desc: 'Bổ Trọng Kiếm tạo khe nứt dung nham kích nổ 3 cột lửa liên hoàn phía trước mặt.', cd: 10.0, energyGain: 23, dmgMult: 2.02, range: 9.2, radius: 3.2, castTime: 0.38, type: 'pyro_fissure', stun: 0.56, knockback: 3.8 },
      { key: 'O', slot: 2, id: 'blazing_aegis', name: 'Hỏa Vực Thiêu Đốt', short: 'Hỏa Vực', desc: 'Tạo Khiên Hỏa 16% HP, hất văng kẻ áp sát và để lại Vòng Lửa Hộ Thể đốt cháy địch xung quanh trong 3.5s!', cd: 12.0, energyGain: 18, dmgMult: 1.32, range: 5.4, radius: 5.4, castTime: 0.28, type: 'pyro_aegis', shieldPct: 0.16, healPct: 0.05, stun: 0.36, knockback: 4.8 },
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
    passive: { id: 'electro_cd_reset', icon: '⚡', name: 'Lôi Tốc Tái Tạo', desc: 'Mỗi lần Lướt Né (L) hoặc tung kỹ năng trúng địch giảm ngay 1.2 giây hồi chiêu toàn bộ chiêu U / I / O!' },
    skills: [
      { key: 'U', slot: 0, id: 'stiletto_blink', name: 'Lôi Ấn Phân Thân', short: 'Phân Thân', desc: 'Để lại Phân Thân Sét (4.5s), dịch chuyển chém chữ X + mở khóa 2 Đòn Đánh Thường Lôi Thiểm lao xuyên địch trong 4s!', cd: 7.0, energyGain: 19, dmgMult: 1.42, range: 10.5, dashDist: 8.5, castTime: 0.26, type: 'electro_stiletto_blink', stun: 0.34, knockback: 1.8 },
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
      maxHp: 3280, atk: 168, moveSpeed: 7.7, jumpPower: 11.8, attackRange: 13.0, rangedBasic: true, lifesteal: 0.06,
      comboCadence: [0.30, 0.32, 0.34, 0.40], comboMult: [0.66, 0.74, 0.86, 1.12]
    },
    palette: {
      hair: 0xdff5ff, hairAccent: 0x57dbff, eyes: '#38d3ff', skin: 0xfff0e6,
      outfitPrimary: 0xf2fbff, outfitSecondary: 0x1d6eb8, shirt: 0xdaf4ff, trim: 0x8ef5ff, cape: 0x2e8bd9,
      weaponPrimary: 0x8eeeff, weaponGlow: 0x59ecff
    },
    avatarTitle: 'Tuyệt Đối Linh Độ',
    passive: { id: 'cryo_frost_chill', icon: '❄', name: 'Sương Hàn Thấu Cốt', desc: 'Đòn thứ 4 & kỹ năng gắn Băng Ấn làm chậm địch 20%; đủ 3 Băng Ấn tự động nổ gây sát thương chuẩn cực lớn!' },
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
    passive: { id: 'anemo_sky_mastery', icon: '🐉', name: 'Ngự Phong Phi Hành', desc: 'Đòn đánh trên không (Bổ Không) & chiêu khi nhảy gây thêm +30% sát thương và hồi ngay +25 Thể Lực!' },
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
    passive: { id: 'void_execute', icon: '⚔', name: 'Nhất Kiếm Đoạt Hồn', desc: 'Đánh từ sau lưng hoặc khi mục tiêu còn dưới 35% máu gây thêm +28% sát thương kết liễu chí mạng!' },
    skills: [
      { key: 'U', slot: 0, id: 'void_iaido', name: 'Cư Hợp Thiểm Trảm', short: 'Cư Hợp', desc: 'Rút Thái Đao lướt xuyên qua mục tiêu trong nháy mắt để lại vệt chém Hư Không đỏ thẫm!', cd: 7.0, energyGain: 20, dmgMult: 1.68, range: 9.5, dashDist: 8.6, castTime: 0.26, type: 'void_iaido_dash', stun: 0.34, knockback: 2.0 },
      { key: 'I', slot: 1, id: 'void_wave', name: 'Huyết Ảnh Kiếm Khí', short: 'Sóng Kiếm', desc: 'Vung Thái Đao phóng 2 làn Sóng Kiếm Vây Cá Mập lướt sát mặt đất cắt xuyên 16m phía trước.', cd: 10.0, energyGain: 23, dmgMult: 1.96, range: 16.0, speed: 28.0, castTime: 0.32, type: 'void_crescent_wave', stun: 0.45, knockback: 3.0 },
      { key: 'O', slot: 2, id: 'void_counter', name: 'Cư Hợp Phản Kích', short: 'Phản Kích', desc: 'Bật thế tụ kiếm Hư Không nhận Khiên 14% HP — lập tức dịch chuyển ra sau lưng kẻ địch chém Phản Trảm Hư Không chí mạng!', cd: 11.5, energyGain: 19, dmgMult: 1.62, range: 11.5, radius: 5.4, castTime: 0.28, type: 'void_counter_stance', shieldPct: 0.14, stun: 0.52, knockback: 3.4 },
      { key: 'R', slot: 3, id: 'void_cleave', name: 'Xé Rách Hư Không', short: 'XÉ KHÔNG', desc: 'Chém 1 nhát xé rách không gian 16m — Cánh Tay Susanoo khổng lồ cầm Đại Kiếm 18m thò ra từ vết xé quét ngang toàn đấu trường!', cd: 22.0, energyCost: 100, dmgMult: 3.50, range: 20.0, radius: 11.0, castTime: 1.00, type: 'burst_rift_susanoo', buffDuration: 8.0, stun: 1.00, knockback: 6.2 }
    ]
  },

  aurelia: {
    id: 'aurelia', name: 'Aurelia', title: 'Thiên Quang Ngự Kiếm Sư', element: 'light', gender: 'female',
    weaponType: 'spiritswords', weaponName: 'Lục Hợp Phi Kiếm',
    archetype: 'Ngự Kiếm Sư Tầm Trung · 6 Phi Kiếm Bay Quanh Người & Vạn Kiếm Quy Tông',
    description: 'Kiếm tiên điều khiển 6 thanh Phi Kiếm Quang hệ lơ lửng sau lưng — đánh thường phóng kiếm bay siêu mượt, giam địch bằng Kiếm Trận và gọi Vạn Kiếm Quy Tông 20m!',
    stats: {
      maxHp: 3320, atk: 170, moveSpeed: 7.8, jumpPower: 12.0, attackRange: 13.2, rangedBasic: true, lifesteal: 0.06,
      comboCadence: [0.28, 0.30, 0.32, 0.38], comboMult: [0.66, 0.74, 0.86, 1.14]
    },
    palette: {
      hair: 0xf4f7ff, hairAccent: 0xffd54f, eyes: '#ffcb3d', skin: 0xfff0e6,
      outfitPrimary: 0xf5f8ff, outfitSecondary: 0xd99b1e, shirt: 0xffffff, trim: 0xffe066, cape: 0xe6b83c,
      weaponPrimary: 0xfff4cc, weaponGlow: 0xffcc33
    },
    avatarTitle: 'Vạn Kiếm Quy Tông',
    passive: { id: 'light_aegis_pulse', icon: '✨', name: 'Kiếm Tâm Hộ Chủ', desc: 'Mỗi 8 giây tự động tạo Lá Chắn Quang 12% HP; khi đang có khiên tăng cố định +15% Sức Tấn Công!' },
    skills: [
      { key: 'U', slot: 0, id: 'light_volley', name: 'Lưu Quang Kiếm Trận', short: '6 Phi Kiếm', desc: 'Phóng đồng loạt 6 thanh Phi Kiếm ánh sáng truy đuổi đâm thẳng vào mục tiêu!', cd: 7.0, energyGain: 20, dmgMult: 1.64, range: 16.5, speed: 30.0, castTime: 0.28, type: 'light_homing_swords', stun: 0.36, knockback: 2.2 },
      { key: 'I', slot: 1, id: 'light_cage', name: 'Thiên Kiếm Trói Hồn', short: 'Kiếm Giam', desc: 'Giáng 8 thanh Quang Kiếm vây tròn khóa cứng vị trí địch từ xa rồi phát nổ ánh sáng.', cd: 10.0, energyGain: 23, dmgMult: 1.94, range: 15.0, radius: 4.8, castTime: 0.34, type: 'light_sword_cage', stun: 0.72, knockback: 1.8 },
      { key: 'O', slot: 2, id: 'light_aegis', name: 'Lục Kiếm Hộ Chủ', short: 'Kiếm Hộ', desc: 'Triệu hồi Khiên Quang 14% HP và kích hoạt 3 loạt Phi Kiếm Tự Động truy kích bắn liên tiếp kẻ địch trong 2.4s!', cd: 12.0, energyGain: 18, dmgMult: 1.46, range: 14.5, radius: 5.4, castTime: 0.26, type: 'light_blade_aegis', shieldPct: 0.14, healPct: 0.05, stun: 0.32, knockback: 2.2 },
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
    passive: { id: 'geo_iron_body', icon: '🛡', name: 'Nham Giáp Bất Hoại', desc: 'Nhận 18% Miễn Thương cố định trước mọi đòn đánh và miễn nhiễm bị hất văng trong lúc tung kỹ năng!' },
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
    passive: { id: 'blood_frenzy_ls', icon: '🩸', name: 'Khát Máu Huyết Nguyệt', desc: 'Máu càng thấp Hút Máu càng tăng mạnh — tăng tối đa +18% Hút Máu bổ sung khi máu dưới 40%!' },
    skills: [
      { key: 'U', slot: 0, id: 'blood_dash', name: 'Huyết Ảnh Xuyên Tâm', short: 'Huyết Lướt', desc: 'Hóa sương đỏ lướt xuyên qua mục tiêu chém chí mạng và Hút Máu hồi 6% HP!', cd: 7.0, energyGain: 19, dmgMult: 1.62, range: 8.8, dashDist: 7.8, castTime: 0.26, type: 'blood_phantom_dash', lifestealPct: 0.06, stun: 0.34, knockback: 2.0 },
      { key: 'I', slot: 1, id: 'blood_spin', name: 'Huyết Nguyệt Toàn Trảm', short: 'Liêm Xoáy', desc: 'Quét Lưỡi Hái 360° kéo địch lại gần, gây sát thương lớn và Hút Máu 8% HP!', cd: 10.0, energyGain: 23, dmgMult: 1.96, range: 6.2, radius: 6.0, castTime: 0.34, type: 'blood_reaper_spin', lifestealPct: 0.08, stun: 0.56, knockback: -2.2 },
      { key: 'O', slot: 2, id: 'blood_mist', name: 'Huyết Vụ Tàng Hình', short: 'Tàng Hình', desc: 'Hóa sương máu tàng hình bất khả xâm phạm 1.1s, tăng 40% tốc chạy lướt thoát hiểm và hồi 9% HP (không cần khiên)!', cd: 11.5, energyGain: 18, dmgMult: 1.25, range: 5.5, radius: 5.5, castTime: 0.24, type: 'blood_mist_veil', healPct: 0.09, stun: 0.30, knockback: 3.0 },
      { key: 'R', slot: 3, id: 'blood_moon', name: 'Huyết Nguyệt Phán Xét', short: 'TRĂNG ĐỎ', desc: 'Nâng Trăng Đỏ Khổng Lồ 18m trên trời, quét Đại Lưỡi Hái 16m xuyên chiến trường và Hút Máu 18% HP!', cd: 22.0, energyCost: 100, dmgMult: 3.42, range: 16.5, radius: 9.0, castTime: 0.90, type: 'burst_blood_moon', lifestealPct: 0.18, buffDuration: 8.0, stun: 0.92, knockback: 5.0 }
    ]
  },

  // ==================== 3 NEW LEGENDS (v9: KI MASTER, SASUKE SUSANOO & COSMIC MAGE!) ====================
  solaris: {
    id: 'solaris', name: 'Solaris', title: 'Thiên Đế Chưởng Pháp', element: 'plasma', gender: 'male',
    weaponType: 'ki_orbs', weaponName: 'Song Cầu Nguyên Khí',
    archetype: 'Chuyên Chưởng Pháp Khí Công · Quang Pháo 18m & Nguyên Khí Cầu Khổng Lồ',
    description: 'Bậc thầy chưởng pháp năng lượng — đánh thường bắn liên hoàn Quả Cầu Khí Công, phóng Quang Pháo dài 18m và ngưng tụ Nguyên Khí Cầu khổng lồ 10m ném hủy diệt đấu trường!',
    stats: {
      maxHp: 3380, atk: 172, moveSpeed: 7.9, jumpPower: 12.4, attackRange: 13.8, rangedBasic: true, lifesteal: 0.06,
      comboCadence: [0.27, 0.29, 0.31, 0.38], comboMult: [0.66, 0.75, 0.88, 1.16]
    },
    palette: {
      hair: 0x10284a, hairAccent: 0x4de8ff, eyes: '#42e8ff', skin: 0xffe4ce,
      outfitPrimary: 0x13284a, outfitSecondary: 0x1d78d8, shirt: 0xf4fbff, trim: 0xffe066, cape: 0x0f4d9c,
      weaponPrimary: 0x38d0ff, weaponGlow: 0x7ef5ff
    },
    avatarTitle: 'Nguyên Khí Cầu Khổng Lồ',
    passive: { id: 'plasma_ki_flow', icon: '🔵', name: 'Nguyên Khí Vô Tận', desc: 'Mỗi kỹ năng trúng địch hồi thêm +10 Nộ và tăng +14% Tốc Chạy trong 3 giây để thả chưởng giữ cự ly!' },
    skills: [
      { key: 'U', slot: 0, id: 'ki_barrage', name: 'Liên Hoàn Khí Đạn', short: 'Khí Đạn', desc: 'Tung chưởng hai tay liên tiếp bắn 5 Quả Cầu Năng Lượng xoáy rực sáng hình quạt về phía địch!', cd: 7.0, energyGain: 20, dmgMult: 1.72, range: 17.0, speed: 30.0, castTime: 0.28, type: 'ki_barrage', stun: 0.34, knockback: 2.2 },
      { key: 'I', slot: 1, id: 'ki_beam', name: 'Thái Dương Quang Pháo', short: 'Quang Pháo', desc: 'Chập hai tay gồng khí bắn Tia Chưởng Quang Pháo khổng lồ dài 18m xuyên thẳng đấu trường!', cd: 10.0, energyGain: 24, dmgMult: 2.08, range: 18.5, castTime: 0.38, type: 'ki_beam', stun: 0.65, knockback: 5.2 },
      { key: 'O', slot: 2, id: 'ki_barrier', name: 'Thuấn Thân Khí Công', short: 'Thuấn Thân', desc: 'Dịch chuyển tức thời lùi 7m tạo khoảng cách an toàn (kiểu Goku), nhận Khiên Khí 14% HP và bắn 1 Quả Cầu Đẩy Lùi!', cd: 11.5, energyGain: 19, dmgMult: 1.42, range: 12.0, radius: 5.0, castTime: 0.24, type: 'ki_barrier', shieldPct: 0.14, healPct: 0.05, stun: 0.36, knockback: 4.8 },
      { key: 'R', slot: 3, id: 'spirit_bomb', name: 'Nguyên Khí Cầu Khổng Lồ', short: 'KHÍ CẦU', desc: 'Bay lên ngưng tụ Quả Cầu Năng Lượng khổng lồ 10m hút ánh sáng khắp đấu trường rồi ném thẳng vào kẻ địch kích nổ 18m!', cd: 22.0, energyCost: 100, dmgMult: 3.55, range: 20.0, radius: 11.5, castTime: 1.15, type: 'burst_spirit_bomb', buffDuration: 8.0, stun: 1.05, knockback: 6.4 }
    ]
  },

  renji: {
    id: 'renji', name: 'Renji', title: 'Tả Luân Nhãn Kiếm Thần', element: 'uchiha', gender: 'male',
    weaponType: 'kusanagi', weaponName: 'Thảo Thế Kiếm Kusanagi',
    archetype: 'Kiếm Sĩ Sasuke · Chidori, Amaterasu, Hoán Đổi & Susanoo Toàn Chân Thể 10s!',
    description: 'Kiếm thần Tả Luân Nhãn mang bộ chiêu Sasuke — Thiên Điểu Chidori, Hắc Viêm Amaterasu, Hoán Đổi Vị Trí và kích hoạt Susanoo Toàn Chân Thể khổng lồ 10 giây cường hóa toàn bộ 3 chiêu thành chiêu của Susanoo!',
    stats: {
      maxHp: 3820, atk: 210, moveSpeed: 8.3, jumpPower: 12.2, attackRange: 4.1, rangedBasic: false, lifesteal: 0.11,
      comboCadence: [0.25, 0.27, 0.29, 0.36], comboMult: [0.80, 0.92, 1.08, 1.42]
    },
    palette: {
      hair: 0x10101c, hairAccent: 0x9b3bff, eyes: '#ff2442', skin: 0xffe6d8,
      outfitPrimary: 0x181529, outfitSecondary: 0x521d8c, shirt: 0xeceaf7, trim: 0xc26eff, cape: 0x2a144a,
      weaponPrimary: 0x161424, weaponGlow: 0xb45cff
    },
    avatarTitle: 'Susanoo Toàn Chân Thể',
    passive: { id: 'uchiha_sharingan_guard', icon: '👁', name: 'Tả Luân Nhãn Phản Kích', desc: 'Khi bị choáng hoặc dính đòn nặng, tự kích hoạt 25% Miễn Thương trong 2.5s và giảm 2.0s hồi chiêu Thiên Thủ Lực (O)!' },
    skills: [
      { key: 'U', slot: 0, id: 'sasuke_chidori', name: 'Thiên Điểu Chidori', short: 'Chidori', susanooShort: '⚡LÔI THƯƠNG', desc: 'Lao lôi điện xuyên địch + mở khóa 2 Đòn Đánh Thường Lôi Kiếm Kusanagi trong 4s! [Trong Susanoo 10s → phóng Ngọn Giáo Thiên Lôi 16m!]', cd: 7.0, energyGain: 20, dmgMult: 1.50, range: 10.0, dashDist: 9.2, castTime: 0.28, type: 'sasuke_chidori', stun: 0.42, knockback: 2.6 },
      { key: 'I', slot: 1, id: 'sasuke_amaterasu', name: 'Hắc Viêm Amaterasu', short: 'Hắc Viêm', susanooShort: '🔥HẮC TIỄN', desc: 'Bùng Lửa Đen Amaterasu thiêu đốt địch 4.5s! [Trong Susanoo 10s → bắn Đại Mũi Tên Hắc Viêm Susanoo nổ biển lửa 8m!]', cd: 10.0, energyGain: 23, dmgMult: 1.94, range: 15.5, radius: 4.6, castTime: 0.34, type: 'sasuke_amaterasu', stun: 0.50, knockback: 2.0 },
      { key: 'O', slot: 2, id: 'sasuke_swap', name: 'Thiên Thủ Lực Hoán Đổi', short: 'Hoán Đổi', susanooShort: '🛡CÁNH CHẤN', desc: 'Hoán đổi vị trí tức thì với đối thủ + chém phản & Khiên 14%! [Trong Susanoo 10s → vỗ Cánh Địa Chấn 9m + Khiên 22%!]', cd: 11.5, energyGain: 19, dmgMult: 1.48, range: 16.0, radius: 6.0, castTime: 0.26, type: 'sasuke_swap', shieldPct: 0.14, healPct: 0.05, stun: 0.44, knockback: 3.6 },
      { key: 'R', slot: 3, id: 'perfect_susanoo', name: 'Susanoo Toàn Chân Thể', short: 'SUSANOO', desc: 'Bật Khổng Lồ Susanoo Toàn Chân Thể 8m bao bọc trong 10 giây! Giáng Đoạn Sơn Trảm 15m, cường hóa đòn đánh & biến cả 3 chiêu U/I/O thành chiêu Susanoo!', cd: 24.0, energyCost: 100, dmgMult: 3.25, range: 16.5, radius: 10.5, castTime: 0.86, type: 'burst_perfect_susanoo', buffDuration: 10.0, shieldPct: 0.22, stun: 0.90, knockback: 5.5 }
    ]
  },

  chronos: {
    id: 'chronos', name: 'Chronos', title: 'Thời Không Tinh Linh Sư', element: 'cosmos', gender: 'female',
    weaponType: 'astral_ring', weaponName: 'Tinh Hoàn Nhật Nguyệt',
    archetype: 'Pháp Sư Thời Không (Sáng Tạo) · Hố Đen Hút, Nghịch Chuyển Hồi Máu & Siêu Tân Tinh',
    description: 'Chiến thần tinh vân điều khiển không gian và thời gian — triệu hồi Hố Đen hút mục tiêu, Nghịch Chuyển Thời Gian hồi máu & giảm hồi chiêu, và kích nổ Tinh Vân Siêu Tân Tinh 18m!',
    stats: {
      maxHp: 3320, atk: 168, moveSpeed: 7.9, jumpPower: 12.2, attackRange: 13.5, rangedBasic: true, lifesteal: 0.07,
      comboCadence: [0.28, 0.30, 0.32, 0.39], comboMult: [0.66, 0.74, 0.86, 1.14]
    },
    palette: {
      hair: 0xdbeeff, hairAccent: 0x52d4ff, eyes: '#5ce8ff', skin: 0xfff2ea,
      outfitPrimary: 0x101c42, outfitSecondary: 0x2663c7, shirt: 0xeef7ff, trim: 0xffe06b, cape: 0x163880,
      weaponPrimary: 0xffdc66, weaponGlow: 0x6ceeff
    },
    avatarTitle: 'Tinh Vân Siêu Tân Tinh',
    passive: { id: 'cosmos_time_echo', icon: '⏳', name: 'Dòng Chảy Thời Gian', desc: 'Sau khi dùng bất kỳ kỹ năng nào, đòn đánh thường kế tiếp đánh xuyên lá chắn và giảm 1.2s hồi chiêu kỹ năng vừa dùng!' },
    skills: [
      { key: 'U', slot: 0, id: 'cosmos_singularity', name: 'Hố Đen Trọng Lực', short: 'Hố Đen', desc: 'Ném Hố Đen Ngân Hà 3D hút mạnh đối thủ về tâm trong 2.5s rồi phát nổ trọng lực!', cd: 8.0, energyGain: 21, dmgMult: 1.74, range: 15.0, radius: 5.8, castTime: 0.30, type: 'cosmos_singularity', stun: 0.52, knockback: -3.2 },
      { key: 'I', slot: 1, id: 'cosmos_rewind', name: 'Nghịch Chuyển Thời Gian', short: 'Quay Ngược', desc: 'Mở Đồng Hồ Ma Pháp lùi né tức thì, hồi ngay 14% HP + Khiên 14% HP và giảm 3s hồi chiêu Hố Đen!', cd: 12.0, energyGain: 19, dmgMult: 1.32, range: 5.5, radius: 5.5, castTime: 0.26, type: 'cosmos_rewind', shieldPct: 0.14, healPct: 0.14, stun: 0.32, knockback: 3.8 },
      { key: 'O', slot: 2, id: 'cosmos_time_slice', name: 'Lưỡi Hái Thời Không', short: 'Cắt Không', desc: 'Rạch 3 đường không gian cắt chéo tại vị trí địch, gây sát thương lớn và làm chậm 45% trong 2.5s!', cd: 9.5, energyGain: 22, dmgMult: 1.92, range: 15.5, radius: 4.8, castTime: 0.32, type: 'cosmos_time_slice', stun: 0.45, knockback: 2.2 },
      { key: 'R', slot: 3, id: 'cosmos_supernova', name: 'Tinh Vân Siêu Tân Tinh', short: 'TÂN TINH', desc: 'Mở Vòm Ngân Hà 18m xoay hành tinh trên trời, đóng băng thời gian địch 1.2s rồi nổ Siêu Tân Tinh hủy diệt!', cd: 22.0, energyCost: 100, dmgMult: 3.44, range: 18.0, radius: 11.0, castTime: 0.95, type: 'burst_supernova', buffDuration: 8.0, stun: 1.00, knockback: 5.4 }
    ]
  },

  // ==================== HERO #12: GOJO SATORU (JUJUTSU KAISEN — LIMITLESS!) ====================
  gojo: {
    id: 'gojo', name: 'Gojo', title: 'Vô Hạ Hạn Chú Thuật Sư', element: 'infinity', gender: 'male',
    weaponType: 'infinity_orbs', weaponName: 'Lục Nhãn · Vô Hạ Hạn',
    archetype: 'Chú Thuật Sư Mạnh Nhất (JJK) · Trọng Kích Hách Đỏ · Vô Hạ Hạn 3s Bất Tử · Hư Thức Tử!',
    description: 'Gojo Satoru phiên bản Shinjuku (1m94) tóc trắng bạc vuốt dựng, mắt xanh Lục Nhãn, áo thun bó cộc tay đen, đai eo đen, quần ống rộng trắng xám và ngọn lửa Chú Lực xanh uốn quanh hai tay — Trọng Kích bắn chưởng Đỏ Hách, Vô Hạ Hạn 3s bất tử và Hư Thức: Tử!',
    stats: {
      maxHp: 3860, atk: 208, moveSpeed: 8.4, jumpPower: 12.8, attackRange: 4.0, rangedBasic: false, lifesteal: 0.10,
      comboCadence: [0.24, 0.26, 0.28, 0.35], comboMult: [0.80, 0.92, 1.08, 1.44]
    },
    palette: {
      hair: 0xf7fbff, hairAccent: 0x45eeff, eyes: '#38e8ff', skin: 0xffeae0,
      outfitPrimary: 0xffffff, outfitSecondary: 0x14161f, shirt: 0xffffff, trim: 0x45eeff, cape: 0x14161f,
      weaponPrimary: 0x24b8ff, weaponGlow: 0x45eeff
    },
    avatarTitle: 'Vô Lượng Không Xứ · Hư Thức Tử',
    passive: { id: 'infinity_six_eyes', icon: '♾', name: 'Lục Nhãn Tối Ưu', desc: 'Giảm 35% tiêu hao Thể Lực toàn bộ hành động; mỗi lần Vô Hạ Hạn (O) chặn được đòn đánh hồi ngay 5% HP & +12 Nộ!' },
    skills: [
      { key: 'U', slot: 0, id: 'gojo_blue', name: 'Thuấn Di · Liên Kích Hắc Thiểm', short: 'HẮC THIỂM', desc: 'Bấm U dịch chuyển áp sát tung Thức 1, sau đó trong 4s tự tay bấm ĐÁNH THƯỜNG để tung tiếp Thức 2 (Thương Hút) → Thức 3 (Phá Giáp) → Thức 4 (⚡ HẮC THIỂM hất tung)!', cd: 8.0, energyGain: 22, dmgMult: 1.92, range: 16.0, castTime: 0.28, type: 'gojo_blue_blitz', stun: 0.56, knockback: 4.4 },
      { key: 'I', slot: 1, id: 'gojo_red', name: 'Thuật Thức: HÁCH (Red)', short: 'HÁCH', desc: 'Búng ngón tay tụ điểm Đỏ Rực bắn Sóng Đẩy Đỏ 16m thổi bay đối thủ văng xa và phá vỡ Khiên!', cd: 9.5, energyGain: 23, dmgMult: 1.98, range: 16.5, castTime: 0.32, type: 'gojo_red', stun: 0.62, knockback: 7.2 },
      { key: 'O', slot: 2, id: 'gojo_infinity', name: 'Vô Hạ Hạn (3s Bất Tử)', short: 'VÔ HẠN', desc: 'Bật Kết Giới Vô Hạ Hạn suốt 3 GIÂY KHÔNG THỂ DÍNH BẤT KỲ ĐÒN ĐÁNH / CHIÊU / NỘ NÀO + Khiên 18% & làm chậm 50% kẻ lại gần!', cd: 16.0, energyGain: 19, dmgMult: 1.25, range: 6.2, radius: 6.2, castTime: 0.26, type: 'gojo_infinity', shieldPct: 0.18, stun: 0.38, knockback: 4.5 },
      { key: 'R', slot: 3, id: 'gojo_purple', name: 'Vô Lượng Không Xứ · Hư Thức Tử', short: 'HƯ THỨC TỬ', desc: 'Mở Lãnh Địa khóa địch rồi hợp nhất Thương + Hách bắn Quả Cầu Tím HƯ THỨC: TỬ 10m bay xuyên TOÀN BỘ BẢN ĐỒ (65m) hủy diệt bất kể khoảng cách!', cd: 23.0, energyCost: 100, dmgMult: 4.15, range: 75.0, radius: 12.0, castTime: 1.15, type: 'burst_gojo_purple', buffDuration: 9.0, stun: 1.20, knockback: 8.5 }
    ]
  },

  // ==================== HERO #13: TOJI FUSHIGURO (JUJUTSU KAISEN — HEAVENLY RESTRICTION!) ====================
  toji: {
    id: 'toji', name: 'Toji', title: 'Sát Thủ Chú Thuật Sư · Thiên Dữ', element: 'cursed', gender: 'male',
    weaponType: 'toji_spear', weaponName: 'Thiên Nghịch Mâu & Vạn Lý Xích',
    archetype: 'Sát Thủ Thể Thuật Siêu Tốc (JJK) · Cơ Động #1 · Xuyên Vô Hạ Hạn & Phá Khiên!',
    description: 'Toji Fushiguro sở hữu Thiên Dữ Chú Phược tốc độ cao nhất đấu trường — đánh tay không siêu tốc 3 đòn đầu, rút Thiên Nghịch Mâu ở đòn 4 & kỹ năng để PHÁ KHIÊN và XUYÊN THẲNG VÔ HẠ HẠN của Gojo! Kèm Vạn Lý Xích kéo 16m, Quỷ Bộ tàng hình ám sát và Nộ 7 nhịp siêu thanh!',
    stats: {
      maxHp: 3780, atk: 215, moveSpeed: 9.1, jumpPower: 13.4, attackRange: 4.15, rangedBasic: false, lifesteal: 0.12,
      comboCadence: [0.27, 0.29, 0.31, 0.40], comboMult: [0.80, 0.94, 1.08, 1.52]
    },
    palette: {
      hair: 0x10131a, hairAccent: 0x262c3b, eyes: '#1e3d36', skin: 0xf6cfb8,
      outfitPrimary: 0x14171f, outfitSecondary: 0x1e2433, shirt: 0x14171f, trim: 0x5c96d6, cape: 0x1a2333,
      weaponPrimary: 0xe6f0fa, weaponGlow: 0x8cc8ff
    },
    avatarTitle: 'Thiên Dữ Chú Phược · Thiên Nghịch Mâu',
    passive: { id: 'cursed_heavenly_body', icon: '🗡', name: 'Thiên Dữ Chú Phược', desc: 'Gây +20% sát thương lên địch đang có Khiên hoặc Vô Hạ Hạn; trong 6s Chiêu Cuối nhảy & dịch chuyển trên không 0 tốn Thể Lực và 0 khựng đòn!' },
    skills: [
      { key: 'U', slot: 0, id: 'toji_spear_blitz', name: 'Song Chú Cụ · Thiên Nghịch & Du Vân', short: 'SONG CHÚ CỤ', desc: 'Tốc biến thép-đen sắc nét rút Thiên Nghịch Mâu chém PHÁ KHIÊN & XUYÊN VÔ HẠ HẠN! Mở khóa 2 Đòn Song Chú Cụ (Quật Du Vân → Đoạt Mệnh Mâu)!', cd: 6.5, energyGain: 22, dmgMult: 1.62, range: 12.5, dashDist: 10.6, castTime: 0.24, type: 'toji_spear_blitz', stun: 0.42, knockback: 2.2 },
      { key: 'I', slot: 1, id: 'toji_chain_pull', name: 'Vạn Lý Xích · Trói Kéo Đập Đất', short: 'VẠN LÝ XÍCH', desc: 'Quất xích thép 18m XUYÊN VÔ HẠ HẠN khóa địch, giật lao vọt áp sát rồi quật ngã ĐẬP VỠ ĐẤT tạo sóng xung kích mực-thép cực lực!', cd: 8.5, energyGain: 23, dmgMult: 1.98, range: 18.0, castTime: 0.28, type: 'toji_chain_pull', stun: 0.72, knockback: 3.2 },
      { key: 'O', slot: 2, id: 'toji_stealth_step', name: 'Quỷ Bộ · Phản Kích Sóng Âm', short: 'QUỶ BỘ', desc: 'Biến mất siêu thanh (Miễn ST 1.0s + Miễn choáng 2.2s + Bứt tốc), nổ SÓNG ÂM áp suất khí đen-bạc khi hiện thân & đòn kế tiếp gây 165% Chí Mạng!', cd: 10.0, energyGain: 20, dmgMult: 1.38, range: 9.5, castTime: 0.20, type: 'toji_stealth_step', stun: 0.35, knockback: 3.2 },
      { key: 'R', slot: 3, id: 'toji_rampage', name: 'Thiên Nghịch Mâu · 6 Giây Không Trảm', short: 'THIÊN NGHỊCH 6s', desc: 'Rút THIÊN NGHỊCH MÂU trong 6 GIÂY! Đứng đất đánh cận chiến siêu nhanh — NHẢY LÊN (Space) + BẤM ĐÁNH (J) để DỊCH CHUYỂN THẲNG TỚI ĐỊCH (24m) xoay vòng 4 Thức Không Trảm cực kỹ năng (Phá Khiên & Xuyên Vô Hạn)!', cd: 20.0, energyCost: 100, dmgMult: 1.65, range: 24.0, radius: 10.0, castTime: 0.36, type: 'burst_toji_rampage', buffDuration: 6.0, stun: 0.55, knockback: 4.5 }
    ]
  },
  megumi: {
    id: 'megumi',
    name: 'Megumi',
    title: 'Thập Chủng Ảnh Pháp Thuật (JJK)',
    element: 'shadow',
    gender: 'male',
    archetype: 'Triệu Hồi Thức Thần (JJK) · Kiếm Bóng Tối · Ngọc Khuyển · Lôi Điểu Nue · Khảm Hợp Ám Ế Đình!',
    description: 'Megumi Fushiguro (đồng phục cao chuyên chú thuật xanh đậm 2 khuy vàng, tóc nhím đen, giày bốt nâu) — chiến đấu bằng kiếm ngắn đen giấu trong bóng tối, nhịp 4 triệu hồi Ngọc Khuyển lao cắn, Lôi Điểu Nue giật choáng, Độn Ảnh + Mãn Tượng phun nước và Bành Trướng Lãnh Địa: Khảm Hợp Ám Ế Đình!',
    weaponType: 'megumi_shadow',
    weaponName: 'Hắc Đao & Thập Chủng Ảnh',
    stats: {
      maxHp: 3820, atk: 208, moveSpeed: 8.2, jumpPower: 12.6, attackRange: 4.2, rangedBasic: false, lifesteal: 0.11,
      comboCadence: [0.26, 0.28, 0.30, 0.40], comboMult: [0.80, 0.92, 1.06, 1.48]
    },
    palette: {
      hair: 0x101420, hairAccent: 0x1c2540, eyes: '#283d54', skin: 0xf4d6c2,
      outfitPrimary: 0x1c213a, outfitSecondary: 0x15192e, shirt: 0x1c213a, trim: 0xd9b856, cape: 0x12182b,
      weaponPrimary: 0x161b2a, weaponGlow: 0x6ba6ff
    },
    avatarTitle: 'Thập Chủng Ảnh · Ám Ế Đình',
    passive: { id: 'shadow_mahoraga_pact', icon: '☸', name: 'Bố Trận Thập Ảnh · Bát Ác Kiếm', desc: 'Dưới 50% HP: bật R tự động triệu hồi cả THẦN TƯỚNG MAHORAGA hỗ chiến 10s (miễn phí)! Trên 50% HP: Giữ R (0.45s) hoặc bấm T để HIẾN TẾ 45% MÁU HIỆN TẠI gọi Mahoraga ngay lập tức!' },
    skills: [
      { key: 'U', slot: 0, id: 'megumi_divine_dog', name: 'Ngọc Khuyển · Hồn (Divine Dog)', short: 'NGỌC KHUYỂN', desc: 'Kết ấn bóng tối triệu hồi SÓI ĐEN NGỌC KHUYỂN lao vồ 15m cắn xé PHÁ KHIÊN địch! Mở khóa 2 Đòn Truy Ảnh chém bóng tối!', cd: 6.5, energyGain: 22, dmgMult: 1.65, range: 15.0, castTime: 0.28, type: 'megumi_divine_dog', stun: 0.42, knockback: 2.2 },
      { key: 'I', slot: 1, id: 'megumi_nue', name: 'Lôi Điểu · Nue (Sấm Sét Hất Tung)', short: 'LÔI ĐIỂU NUE', desc: 'Triệu hồi Chim Sét Khổng Lồ NUE sà xuống oanh tạc lôi điện diện rộng, GIẬT TÊ LIỆT (0.75s) & HẤT TUNG mục tiêu!', cd: 8.5, energyGain: 23, dmgMult: 1.92, range: 16.5, radius: 6.4, castTime: 0.30, type: 'megumi_nue', stun: 0.75, knockback: 3.4 },
      { key: 'O', slot: 2, id: 'megumi_shadow_elephant', name: 'Độn Ảnh · Mãn Tượng (Lặn Bóng & Voi Nước)', short: 'ĐỘN ẢNH · VOI', desc: 'Lặn xuống vũng bóng tối (Miễn ST 1.0s + Miễn choáng 2.0s), lướt né rồi triệu hồi MÃN TƯỢNG phun sóng nước áp lực cao đẩy lùi địch!', cd: 10.5, energyGain: 20, dmgMult: 1.56, range: 14.5, radius: 6.2, castTime: 0.26, type: 'megumi_shadow_elephant', stun: 0.48, knockback: 6.4, healPct: 0.08 },
      { key: 'R', slot: 3, id: 'megumi_chimera_garden', name: 'Bành Trướng Lãnh Địa · Khảm Hợp Ám Ế Đình', short: 'ÁM Ế ĐÌNH', desc: 'Phủ biển bóng đen 20m trong 8 giây làm chậm địch, triệu hồi NGỌC KHUYỂN + LÔI ĐIỂU NUE + PHÂN THÂN BÓNG tổng tấn công liên hoàn cực lực!', cd: 21.0, energyCost: 100, dmgMult: 3.85, range: 22.0, radius: 20.0, castTime: 0.95, type: 'burst_chimera_garden', buffDuration: 8.0, stun: 0.95, knockback: 5.5 }
    ]
  },
  sukuna: {
    id: 'sukuna',
    name: 'Sukuna',
    title: 'Nguyền Vương · Phục Ma Ngự Trù Tử',
    element: 'shrine',
    gender: 'male',
    archetype: 'Vua Lời Nguyền (JJK) · Giải & Bát Cắt Không Gian · Hỏa Tiễn Fuga · Phục Ma Ngự Trù Tử!',
    description: 'Ryomen Sukuna (phiên bản Shibuya cởi trần xăm hắc ấn, tóc hồng vuốt dựng, giày đỏ) — tung Giải (Dismantle) tầm xa kèm 2 đòn cường hóa tay, Bát (Cleave) xé giáp, Khai · Hỏa Tiễn Fuga nổ cột lửa nhiệt áp và Bành Trướng Lãnh Địa: Phục Ma Ngự Trù Tử xuyên Vô Hạ Hạn!',
    weaponType: 'sukuna_cleave',
    weaponName: 'Ngự Trù Tử · Giải & Bát',
    stats: {
      maxHp: 4050, atk: 218, moveSpeed: 8.5, jumpPower: 13.0, attackRange: 4.4, rangedBasic: false, lifesteal: 0.13,
      comboCadence: [0.22, 0.24, 0.26, 0.34], comboMult: [0.82, 0.94, 1.10, 1.50]
    },
    palette: {
      hair: 0xf58ca0, hairAccent: 0xc9556e, eyes: '#ff2b45', skin: 0xf5ceb6,
      outfitPrimary: 0x161a29, outfitSecondary: 0x0e1018, shirt: 0xf5ceb6, trim: 0xff2442, cape: 0x1a050b,
      weaponPrimary: 0xff2442, weaponGlow: 0xff7733
    },
    avatarTitle: 'Nguyền Vương · Phục Ma',
    passive: { id: 'shrine_hemorrhage', icon: '⛩', name: 'Ngự Trù Hấp Huyết', desc: 'Mỗi 4 đòn đánh/chém trúng địch kích hoạt Huyết Ấn cắt sâu 3% HP tối đa địch và hồi ngay 4% HP cho Sukuna!' },
    skills: [
      { key: 'U', slot: 0, id: 'sukuna_dismantle', name: 'Giải (Dismantle) · Liên Trảm Vô Hình', short: 'GIẢI', desc: 'Vung tay bắn loạt nhát chém vô hình xé toạc không gian 22m! Mở khóa 2 Đòn Cường Hóa Tay (Bát Cận Chiến → Lưới Nhện Nát Sàn) trong 4.2s!', cd: 6.5, energyGain: 20, dmgMult: 1.55, range: 22.0, castTime: 0.24, type: 'sukuna_dismantle', stun: 0.34, knockback: 2.2 },
      { key: 'I', slot: 1, id: 'sukuna_cleave', name: 'Bát (Cleave) · Khắc Lưới Đoạt Mệnh', short: 'BÁT', desc: 'Tốc biến áp sát vung trảo khắc lưới chém đỏ-đen nghiền nát mục tiêu, PHÁ KHIÊN & gây thêm sát thương theo máu tối đa địch!', cd: 8.5, energyGain: 22, dmgMult: 1.94, range: 12.5, dashDist: 10.5, castTime: 0.28, type: 'sukuna_cleave', stun: 0.62, knockback: 3.4 },
      { key: 'O', slot: 2, id: 'sukuna_fuga', name: 'Khai ■ · Hỏa Tiễn Diệt Thế (Fuga)', short: 'KHAI · FUGA', desc: 'Niệm "Khai", kéo cung tụ mũi tên thần hỏa khổng lồ bắn xuyên 36m và phát nổ cột lửa nhiệt áp thiêu rụi cả đấu trường!', cd: 12.5, energyGain: 25, dmgMult: 2.42, range: 36.0, radius: 9.0, castTime: 0.44, type: 'sukuna_fuga', stun: 0.72, knockback: 6.8 },
      { key: 'R', slot: 3, id: 'sukuna_shrine', name: 'Bành Trướng Lãnh Địa · Phục Ma Ngự Trù Tử', short: 'PHỤC MA', desc: 'Triệu hồi Đền Quỷ 3D khổng lồ sau lưng, giáng cơn mưa Giải & Bát cắt nát toàn bộ chiến trường 24m (XUYÊN VÔ HẠ HẠN GOJO) + kết liễu bằng Liệt Hỏa Fuga!', cd: 22.0, energyCost: 100, dmgMult: 4.20, range: 28.0, radius: 22.0, castTime: 1.15, type: 'burst_malevolent_shrine', buffDuration: 9.5, stun: 1.10, knockback: 7.5 }
    ]
  },
  mahoraga: {
    id: 'mahoraga',
    name: 'Boss Mahoraga',
    title: 'Bát Ác Kiếm · Dị Giới Thần Tướng',
    element: 'divine',
    gender: 'male',
    archetype: 'Boss Khổng Lồ Cao 7.6m · Pháp Luân 8 Cạnh Tự Xoay Thích Nghi & Thối Ma Kiếm!',
    description: 'Thần Tướng Bát Ác Kiếm Ma Hư La Già khổng lồ giữa đấu trường Shibuya — Pháp Luân vàng 8 cạnh xoay KENG! để thích nghi giảm sát thương chiêu trùng lặp và hồi máu!',
    weaponType: 'mahoraga_blade',
    weaponName: 'Thối Ma Kiếm & Pháp Luân 8 Cạnh',
    isBoss: true,
    stats: {
      maxHp: 15000, atk: 162, moveSpeed: 6.2, jumpPower: 13.5, attackRange: 7.6, rangedBasic: false, lifesteal: 0.015,
      comboCadence: [0.58, 0.62, 0.68, 0.82], comboMult: [0.90, 1.00, 1.15, 1.45]
    },
    palette: {
      hair: 0xe8edf5, hairAccent: 0xf7d358, eyes: '#ffd95e', skin: 0xe5ebf2,
      outfitPrimary: 0x263330, outfitSecondary: 0xeef2f7, shirt: 0xe5ebf2, trim: 0xf7d358, cape: 0x263330,
      weaponPrimary: 0xf7fbff, weaponGlow: 0xffd75e
    },
    avatarTitle: 'Thần Tướng Thích Nghi',
    skills: [
      { key: 'U', slot: 0, id: 'maho_cleave', name: 'Thối Ma Trảm', short: 'THỐI MA', desc: 'Vung Thối Ma Kiếm khổng lồ tạo sóng năng lượng dương cực đại.', cd: 5.5, energyGain: 22, dmgMult: 1.45, range: 16.0, castTime: 0.52, type: 'maho_cleave', stun: 0.45, knockback: 5.0 },
      { key: 'I', slot: 1, id: 'maho_leap', name: 'Thiên Giáng Phá Địa', short: 'PHÁ ĐỊA', desc: 'Nhảy vọt lên trời giáng cú đập 2 tay nứt toác đấu trường.', cd: 8.5, energyGain: 25, dmgMult: 1.85, range: 24.0, radius: 11.5, castTime: 0.70, type: 'maho_leap', stun: 0.75, knockback: 7.5 },
      { key: 'O', slot: 2, id: 'maho_wheel', name: 'Pháp Luân · Thích Nghi', short: 'THÍCH NGHI', desc: 'Xoay Pháp Luân 8 cạnh vàng rực, hồi phục và tăng kháng sát thương.', cd: 12.0, energyGain: 20, dmgMult: 1.15, range: 14.0, radius: 11.5, castTime: 0.50, type: 'maho_wheel', stun: 0.40, knockback: 6.5 },
      { key: 'R', slot: 3, id: 'maho_rampage', name: 'Thần Tướng Cuồng Nộ · Bát Quái Đoạn Không', short: 'BÁT QUÁI', desc: 'Gầm vang chấn động, phóng 8 luồng chém dương năng càn quét toàn sân!', cd: 18.0, energyCost: 100, dmgMult: 2.65, range: 30.0, radius: 19.0, castTime: 0.95, type: 'burst_maho_rampage', stun: 0.90, knockback: 9.0 }
    ]
  }
};

export const HERO_LIST = ['kael', 'raijin', 'selene', 'sylph', 'kuro', 'aurelia', 'atlas', 'nyx', 'solaris', 'renji', 'chronos', 'gojo', 'toji', 'sukuna', 'megumi'];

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
