const fs = require('fs');
const path = require('path');
const mysql = require('mysql2/promise');
const bcrypt = require('bcryptjs');
require('dotenv').config({ path: path.join(__dirname, '../../.env') });

const IMG_DIR = path.join(__dirname, '../../../frontend/images');
const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/128.0.0.0 Safari/537.36';

async function fetchWithTimeout(url, options = {}, ms = 7000) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), ms);
  try {
    return await fetch(url, { ...options, signal: controller.signal, redirect: 'follow' });
  } finally {
    clearTimeout(timer);
  }
}

function decodeHtml(str) {
  return str
    .replace(/&quot;/g, '"')
    .replace(/&#34;/g, '"')
    .replace(/&amp;/g, '&')
    .replace(/&#39;/g, "'");
}

async function searchBing(query, isLandscape = false) {
  const filter = isLandscape ? '&qft=+filterui:aspect-wide' : '&qft=+filterui:aspect-tall';
  const url = `https://www.bing.com/images/async?q=${encodeURIComponent(query)}&first=1&count=35&adlt=moderate${filter}`;
  try {
    const res = await fetchWithTimeout(url, {
      headers: { 'User-Agent': UA, 'Accept-Language': 'vi-VN,vi;q=0.9,en;q=0.8' },
    }, 9000);
    if (!res.ok) return [];
    const html = await res.text();
    const list = [];
    const regex = /m=["'](\{[^"']+\})["']/g;
    let m;
    while ((m = regex.exec(html)) !== null) {
      try {
        const obj = JSON.parse(decodeHtml(m[1]));
        if (obj.murl || obj.turl) list.push({ murl: obj.murl || '', turl: obj.turl || '' });
      } catch {}
    }
    return list;
  } catch {
    return [];
  }
}

async function scrapeVnFashionFallback() {
  const urls = ['https://jm.com.vn/', 'https://jm.com.vn/dam-pc564998.html'];
  const found = [];
  for (const pageUrl of urls) {
    try {
      const res = await fetchWithTimeout(pageUrl, { headers: { 'User-Agent': UA } }, 8000);
      if (!res.ok) continue;
      const html = await res.text();
      const re = /(?:data-src|src)=["'](https:\/\/[^"']+\.(?:jpg|jpeg|png|webp)(?:\?[^"']*)?)["']/gi;
      let m;
      while ((m = re.exec(html)) !== null) {
        const u = m[1];
        if (!/logo|icon|banner-icon|payment|bct|facebook|youtube|zalo|svg|gif/i.test(u)) {
          found.push({ murl: u, turl: '' });
        }
      }
    } catch {}
  }
  return found;
}

const SKIP_HOST_RE = /tiktok|instagram|facebook|fbcdn|pinimg\.com\/originals|shutterstock|gettyimages|istockphoto|alamy|depositphotos|123rf|dreamstime/i;

async function tryDownloadUrl(url) {
  if (!url || !url.startsWith('http') || SKIP_HOST_RE.test(url)) return null;
  try {
    const res = await fetchWithTimeout(url, {
      headers: { 'User-Agent': UA, Accept: 'image/avif,image/webp,image/apng,image/*,*/*;q=0.8' },
    }, 6000);
    if (!res.ok) return null;
    const ct = (res.headers.get('content-type') || '').toLowerCase();
    if (!ct.startsWith('image/') || ct.includes('svg') || ct.includes('gif')) return null;
    const buf = Buffer.from(await res.arrayBuffer());
    if (buf.length < 4000) return null;
    const ext = ct.includes('webp') ? '.webp' : ct.includes('png') ? '.png' : '.jpg';
    return { buf, ext };
  } catch {
    return null;
  }
}

async function downloadPool(pool, count, prefix, usedUrls, fallbackPool) {
  const combined = [...pool, ...fallbackPool];
  const saved = [];
  for (const item of combined) {
    if (saved.length >= count) break;
    const key = item.murl || item.turl;
    if (!key || usedUrls.has(key)) continue;
    usedUrls.add(key);

    let img = await tryDownloadUrl(item.murl);
    if (!img && item.turl) img = await tryDownloadUrl(item.turl);
    if (!img) continue;

    const fileName = `${prefix}_${String(saved.length + 1).padStart(2, '0')}${img.ext}`;
    fs.writeFileSync(path.join(IMG_DIR, fileName), img.buf);
    saved.push(`/images/${fileName}`);
  }
  return saved;
}

const rawProducts = [
  // ==================== ĐẦM (12 mẫu) ====================
  ['JM01', 'Đầm Party 2 dây tà vắt bung', 'DM_DAM', 'BST_02', 1055000, 5, 287, 1, 1, 'Tơ Organza Hàn Quốc', 'Thiết kế 2 dây mảnh tôn xương quai xanh, phần tà vắt bung mềm mại tạo hiệu ứng bay bổng khi di chuyển.'],
  ['JM02', 'Đầm Party cổ tròn chân váy cách điệu', 'DM_DAM', 'BST_05', 995000, 10, 294, 1, 1, 'Tuytsi cao cấp', 'Phom dáng chữ A chiết eo khéo léo, cổ tròn thanh lịch kết hợp chân váy cắt xẻ tinh tế phù hợp đi tiệc và đi làm.'],
  ['JM03', 'Đầm Xuân Hè tay bồng xếp ly eo đính nơ', 'DM_DAM', 'BST_03', 855000, 5, 312, 1, 1, 'Lụa Habutai mềm mịn', 'Tay bồng nhẹ che khuyết điểm bắp tay, chi tiết xếp ly eo tạo đường cong tự nhiên và thoáng mát cả ngày.'],
  ['JM04', 'Đầm cổ U phối tơ nhún cổ chân A', 'DM_DAM', 'BST_02', 895000, 50, 343, 1, 0, 'Tơ nhún phối lót lụa', 'Điểm nhấn cổ U tôn dáng gọn gàng, chất tơ mỏng nhẹ đi kèm lớp lót cotton lụa thấm hút tốt.'],
  ['JM05', 'Đầm midi công sở cổ đức thắt đai rời', 'DM_DAM', 'BST_01', 925000, 15, 218, 0, 1, 'Cotton lạnh ít nhăn', 'Phong cách công sở chuẩn mực với cổ đức đứng phom, tặng kèm đai rời giúp tùy chỉnh vòng eo linh hoạt.'],
  ['JM06', 'Đầm dạ tiệc trễ vai dáng dài xẻ tà', 'DM_DAM', 'BST_06', 1250000, 20, 176, 0, 1, 'Satin lụa nhập khẩu', 'Bề mặt satin bắt sáng nhẹ nhàng, đường xẻ tà cao vừa phải mang lại vẻ quyến rũ sang trọng.'],
  ['JM39', 'Đầm lụa dáng dài cổ đổ dự tiệc cưới', 'DM_DAM', 'BST_06', 1190000, 10, 326, 1, 1, 'Lụa tơ tằm bóng nhẹ', 'Thiết kế cổ đổ rủ tự nhiên đầy khí chất, tôn dáng mảnh mai cho các buổi tiệc tối và sự kiện.'],
  ['JM40', 'Đầm sơ mi chiết eo phối đai da thanh lịch', 'DM_DAM', 'BST_01', 890000, 15, 265, 0, 1, 'Cotton Poplin Nhật', 'Dáng sơ mi gọn gàng đi kèm đai da bản nhỏ giúp hack vòng eo con kiến chuẩn phong cách công sở hiện đại.'],
  ['JM41', 'Đầm maxi voan tơ hai tầng bay bổng', 'DM_DAM', 'BST_03', 960000, 20, 241, 0, 1, 'Voan tơ 2 lớp thoáng mát', 'Chân váy xòe hai tầng thướt tha, lý tưởng cho những chuyến du lịch biển hoặc dạo phố cuối tuần.'],
  ['JM42', 'Đầm công sở peplum che khuyết điểm vòng eo', 'DM_DAM', 'BST_01', 945000, 10, 310, 1, 1, 'Tuytsi co giãn nhẹ', 'Chi tiết bèo peplum tinh tế giúp che bụng dưới khéo léo, giữ phom đứng suốt ngày dài làm việc.'],
  ['JM43', 'Đầm xòe tiểu thư phối ren cổ trụ tay lỡ', 'DM_DAM', 'BST_02', 1020000, 15, 279, 0, 1, 'Ren chỉ Pháp phối lót lụa', 'Cổ trụ đính cúc ngọc nhẹ nhàng phối tay ren xuyên thấu tinh tế mang nét đẹp ngọt ngào cổ điển.'],
  ['JM44', 'Đầm đuôi cá ôm dáng tôn đường cong sang trọng', 'DM_DAM', 'BST_05', 1150000, 25, 298, 1, 1, 'Crepe cao cấp', 'Phom ôm vừa vặn kết hợp phần tà đuôi cá mềm mại tạo bước đi uyển chuyển và sang trọng.'],

  // ==================== VÁY BODY (7 mẫu) ====================
  ['JM25', 'Váy body ôm dáng cổ vuông tay dài tôn eo', 'DM_VAYBODY', 'BST_05', 795000, 10, 358, 1, 1, 'Thun gân cao cấp co giãn 4 chiều', 'Thiết kế cổ vuông khoe khéo phần xương quai xanh, chất vải dày dặn ôm trọn đường cong mà không lộ khuyết điểm.'],
  ['JM26', 'Váy body trễ vai xếp ly hông quyến rũ', 'DM_VAYBODY', 'BST_06', 865000, 15, 342, 1, 1, 'Lụa thun Hàn Quốc', 'Kỹ thuật rút nhún xếp ly dọc hông tạo hiệu ứng eo thon hông nở, cực kỳ nổi bật trong các buổi tiệc tối.'],
  ['JM27', 'Váy body hai dây satin dự tiệc sang trọng', 'DM_VAYBODY', 'BST_06', 920000, 20, 289, 1, 1, 'Satin lụa mịn', 'Phom slip-dress ôm nhẹ theo cơ thể, dây vai tăng đơ điều chỉnh linh hoạt và có lót ngực kín đáo.'],
  ['JM28', 'Váy body len tăm cổ tròn dáng midi ôm sát', 'DM_VAYBODY', 'BST_04', 745000, 10, 274, 0, 1, 'Len tăm mịn không xù', 'Mềm mại, giữ ấm nhẹ cho thời tiết giao mùa, dễ phối cùng áo khoác blazer hoặc trench coat.'],
  ['JM29', 'Váy body cổ yếm hở lưng thanh lịch', 'DM_VAYBODY', 'BST_02', 840000, 30, 315, 1, 1, 'Tuytsi thun cao cấp', 'Cổ yếm tôn bờ vai mảnh mai, điểm nhấn dây đan sau lưng tinh tế vừa gợi cảm vừa giữ nét sang trọng.'],
  ['JM30', 'Váy body tay bồng phối nơ ngực tiểu thư', 'DM_VAYBODY', 'BST_03', 815000, 15, 263, 0, 1, 'Umi Hàn dày mịn', 'Sự kết hợp hoàn hảo giữa dáng body tôn dáng và tay bồng nữ tính, phù hợp đi hẹn hò hoặc dạo phố.'],
  ['JM31', 'Váy body nhung tăm xẻ đùi cao cấp', 'DM_VAYBODY', 'BST_04', 980000, 25, 237, 0, 1, 'Nhung lụa ánh nhẹ', 'Chất nhung mịn sang trọng kết hợp đường xẻ đùi cao giúp đôi chân trông dài và thon thả hơn.'],

  // ==================== VÁY NGẮN (7 mẫu) ====================
  ['JM32', 'Váy ngắn chữ A dáng babydoll cổ sen', 'DM_VAYNGAN', 'BST_03', 645000, 10, 364, 1, 1, 'Cotton lụa thoáng mát', 'Phom ngắn trên gối trẻ trung hack chiều cao tuyệt đối, chi tiết cổ sen viền ren ngọt ngào.'],
  ['JM33', 'Váy ngắn dạ tweed phối cúc ngọc tiểu thư', 'DM_VAYNGAN', 'BST_04', 895000, 15, 338, 1, 1, 'Dạ Tweed dệt kim tuyến', 'Thiết kế hai túi nắp giả kèm hàng cúc ngọc trai nổi bật, đứng phom chuẩn sang chảnh.'],
  ['JM34', 'Váy ngắn xếp ly tennis trẻ trung kèm quần bảo hộ', 'DM_VAYNGAN', 'BST_03', 595000, 20, 391, 1, 1, 'Kaki tuytsi giữ nếp', 'Nếp ly sắc nét kết hợp cạp cao tôn eo, may sẵn lớp quần lót đồng màu bên trong cực kỳ an tâm.'],
  ['JM35', 'Váy ngắn cổ vest chiết eo công sở hiện đại', 'DM_VAYNGAN', 'BST_01', 835000, 10, 276, 0, 1, 'Tuytsi 2 lớp cao cấp', 'Cổ vest thanh lịch biến hóa trong phom váy ngắn năng động, phù hợp cả đi làm lẫn đi cà phê cùng bạn bè.'],
  ['JM36', 'Váy ngắn tay phồng voan tơ hoa nhí dạo phố', 'DM_VAYNGAN', 'BST_02', 675000, 30, 304, 1, 1, 'Voan tơ in họa tiết', 'Họa tiết hoa nhí thanh nhã trên nền kem dịu mắt, chiết eo cao giúp cân đối tỷ lệ cơ thể.'],
  ['JM37', 'Váy ngắn cúp ngực phối tùng xòe bồng bềnh', 'DM_VAYNGAN', 'BST_06', 945000, 20, 258, 0, 1, 'Tafta ánh nhẹ dựng phom', 'Phần thân trên dựng gọng nhẹ giữ dáng chắc chắn, tùng váy xòe bồng chuẩn nàng thơ dự tiệc sinh nhật.'],
  ['JM38', 'Váy ngắn cổ V rút dây eo tôn chân dài', 'DM_VAYNGAN', 'BST_03', 625000, 15, 292, 0, 1, 'Linen lụa mềm rủ', 'Cổ V thanh thoát giúp gương mặt thon gọn, dây rút điều chỉnh độ ôm eo linh hoạt theo số đo.'],

  // ==================== ÁO (5 mẫu) ====================
  ['JM07', 'Áo kiểu nhún chân ngực cổ ngang', 'DM_AO', 'BST_03', 555000, 10, 308, 1, 1, 'Voan tơ cao cấp', 'Thiết kế nhún chân ngực nữ tính, dễ dàng kết hợp cùng quần âu ống suông hoặc chân váy bút chì.'],
  ['JM08', 'Áo Xuân Hè dáng suông cổ đức phối cà vạt', 'DM_AO', 'BST_01', 555000, 30, 294, 1, 0, 'Poplin Cotton', 'Sơ mi cách điệu kèm dây cà vạt tháo rời, mang hơi thở thanh lịch kiểu Pháp cho ngày làm việc năng động.'],
  ['JM09', 'Áo croptop cổ đức cách điệu đính nơ', 'DM_AO', 'BST_02', 585000, 50, 329, 1, 0, 'Tơ linen thoáng mát', 'Dáng ngắn hack chiều cao tối đa, phối nơ cổ nhỏ xinh cùng hai túi ốp tạo điểm nhấn trẻ trung.'],
  ['JM10', 'Áo dáng ngắn cổ sen phối cúc ngọc', 'DM_AO', 'BST_06', 585000, 5, 336, 1, 1, 'Tơ Nhật mềm rủ', 'Hàng cúc bọc ngọc trai thủ công tinh xảo, cổ sen bo tròn mang nét ngọt ngào thanh tao.'],
  ['JM11', 'Áo sơ mi lụa tay dài cổ nơ rủ', 'DM_AO', 'BST_01', 625000, 10, 245, 0, 1, 'Lụa Satin chống nhăn', 'Chất lụa mịn mướt trên da, dây nơ cổ bản mảnh có thể thắt nơ hoặc thả buông đầy phóng khoáng.'],

  // ==================== QUẦN (4 mẫu) ====================
  ['JM12', 'Quần âu ống suông cạp cao xếp ly đôi', 'DM_QUAN', 'BST_01', 695000, 10, 385, 1, 1, 'Tuytsi đứng phom', 'Phom ống suông kéo dài đôi chân, xếp ly trước tinh tế che bụng dưới hiệu quả.'],
  ['JM13', 'Quần baggy công sở cạp phối khuy đồng', 'DM_QUAN', 'BST_05', 645000, 15, 264, 0, 1, 'Kaki mềm co giãn nhẹ', 'Độ ôm vừa vặn theo dáng chân, cử động thoải mái suốt 8 tiếng làm việc.'],
  ['JM14', 'Quần culottes dáng lửng xếp tầng', 'DM_QUAN', 'BST_03', 595000, 20, 198, 0, 0, 'Linen bột cao cấp', 'Thiết kế ống rộng thoáng nhẹ, phù hợp dạo phố cuối tuần hoặc du lịch biển.'],
  ['JM15', 'Quần short dạ tweed cạp cao viền chỉ nổi', 'DM_QUAN', 'BST_04', 545000, 30, 231, 1, 0, 'Dạ Tweed dệt ánh kim', 'Phom short chữ A gọn gàng, phối cùng áo blazer đồng bộ tạo set đồ thời thượng.'],

  // ==================== CHÂN VÁY (3 mẫu) ====================
  ['JM16', 'Chân váy chữ A dáng dài phối cúc bọc', 'DM_CHANVAY', 'BST_01', 625000, 10, 278, 1, 1, 'Tuytsi Hàn Quốc', 'Độ dài qua gối lịch sự, hàng cúc bọc chạy dọc thân trước tạo hiệu ứng thon gọn.'],
  ['JM17', 'Chân váy xếp ly tơ mềm dáng midi', 'DM_CHANVAY', 'BST_02', 685000, 15, 319, 1, 1, 'Tơ voan dập ly nhiệt', 'Đường ly nhỏ sắc nét giữ nếp bền lâu sau nhiều lần giặt, có lớp lót lụa kín đáo.'],
  ['JM18', 'Chân váy bút chì xẻ sau tôn dáng', 'DM_CHANVAY', 'BST_05', 565000, 30, 205, 0, 0, 'Cotton co giãn 4 chiều', 'Ôm gọn vòng hông nhưng vẫn dễ di chuyển nhờ đường xẻ tinh tế phía sau.'],

  // ==================== ÁO KHOÁC (3 mẫu) ====================
  ['JM19', 'Áo Blazer dáng ngắn cổ đức rời tay dài', 'DM_AOKHOAC', 'BST_04', 1125000, 10, 412, 1, 1, 'Tuytsi 2 lớp cao cấp', 'Best-seller của BST Blazer: cầu vai dựng chuẩn xác, phần cổ đức có thể tháo rời biến hóa 2 phong cách.'],
  ['JM20', 'Áo khoác dạ Tweed viền ruy băng cổ tròn', 'DM_AOKHOAC', 'BST_04', 1390000, 15, 267, 1, 1, 'Dạ Tweed Pháp', 'Cổ tròn sang trọng phối viền ruy băng dệt thủ công và cúc kim loại mạ vàng sáng bóng.'],
  ['JM21', 'Áo Trench Coat dáng dài thắt đai cổ điển', 'DM_AOKHOAC', 'BST_04', 1550000, 20, 189, 0, 1, 'Kaki chống thấm nhẹ', 'Thiết kế hai hàng cúc vượt thời gian, dễ khoác ngoài đầm liền hoặc áo len cổ lọ mùa thu đông.'],

  // ==================== PHỤ KIỆN (3 mẫu) ====================
  ['JM22', 'Túi xách da mềm khóa kim loại tối giản', 'DM_PHUKIEN', 'BST_05', 790000, 10, 254, 1, 1, 'Da microfiber cao cấp', 'Phom hộp thanh lịch đựng vừa điện thoại, ví dài và đồ trang điểm, kèm dây đeo chéo tháo rời.'],
  ['JM23', 'Khăn lụa vuông họa tiết hoa nhài 70x70', 'DM_PHUKIEN', 'BST_02', 295000, 0, 192, 0, 1, 'Lụa tơ tằm mềm', 'Phụ kiện nâng tầm mọi set đồ công sở: dùng quàng cổ, buộc tóc hoặc trang trí quai túi.'],
  ['JM24', 'Thắt lưng da bản nhỏ mặt khóa vuông', 'DM_PHUKIEN', 'BST_01', 345000, 15, 310, 1, 0, 'Da thật phủ bóng nhẹ', 'Bản mảnh 1.8cm tạo điểm nhấn eo cho đầm suông và quần âu cạp cao.'],
];

const colorPalettes = [
  [['Kem Be', '#E8DFD3'], ['Đen Than', '#1C1C1C']],
  [['Trắng Ngà', '#F6F3EC'], ['Hồng Phấn', '#E8C5C8']],
  [['Nâu Tây', '#8C6A54'], ['Đen Tuyền', '#141414']],
  [['Đỏ Rượu', '#7A1F2B'], ['Trắng Kem', '#F4F1EA']],
  [['Xanh Pastel', '#BFD2DC'], ['Đen Than', '#1C1C1C']],
];

(async () => {
  fs.mkdirSync(IMG_DIR, { recursive: true });
  for (const f of fs.readdirSync(IMG_DIR)) {
    if (/\.(jpg|jpeg|png|webp)$/i.test(f)) fs.unlinkSync(path.join(IMG_DIR, f));
  }

  console.log('1. Dang tim & tai bo anh mau nu Viet Nam ve frontend/images/ ...');
  const [
    heroRes,
    lookRes,
    damRes,
    bodyRes,
    nganRes,
    aoRes,
    quanRes,
    cvRes,
    khoacRes,
    pkRes,
    vnFallback,
  ] = await Promise.all([
    searchBing('lookbook thoi trang nu thiet ke viet nam JM dress design', true),
    searchBing('lookbook dam vay nu thiet ke viet nam sang trong', false),
    searchBing('dam thiet ke nu du tiec cong so JM viet nam', false),
    searchBing('vay body om dang nu dep sang trong viet nam', false),
    searchBing('vay ngan chu a tieu thu nu dep viet nam', false),
    searchBing('ao kieu so mi nu thiet ke cong so JM viet nam', false),
    searchBing('quan au ong suong nu cong so dep viet nam', false),
    searchBing('chan vay xep ly chu a nu cong so dep viet nam', false),
    searchBing('ao blazer khoac da tweed nu dep viet nam', false),
    searchBing('tui xach nu thoi trang cong so sang trong viet nam', false),
    scrapeVnFashionFallback(),
  ]);

  const used = new Set();
  const [
    heroImgs,
    lookImgs,
    damImgs,
    bodyImgs,
    nganImgs,
    aoImgs,
    quanImgs,
    cvImgs,
    khoacImgs,
    pkImgs,
  ] = await Promise.all([
    downloadPool(heroRes, 3, 'hero', used, vnFallback),
    downloadPool(lookRes, 3, 'look', used, vnFallback),
    downloadPool(damRes, 12, 'dam', used, vnFallback),
    downloadPool(bodyRes, 7, 'body', used, vnFallback),
    downloadPool(nganRes, 7, 'ngan', used, vnFallback),
    downloadPool(aoRes, 5, 'ao', used, vnFallback),
    downloadPool(quanRes, 4, 'quan', used, vnFallback),
    downloadPool(cvRes, 3, 'cv', used, vnFallback),
    downloadPool(khoacRes, 3, 'khoac', used, vnFallback),
    downloadPool(pkRes, 3, 'pk', used, vnFallback),
  ]);

  const allLocal = [...damImgs, ...bodyImgs, ...nganImgs, ...aoImgs, ...quanImgs, ...cvImgs, ...khoacImgs, ...pkImgs, ...lookImgs];
  if (allLocal.length < 5) {
    throw new Error('Khong tai duoc anh nao ve may. Vui long kiem tra ket noi mang!');
  }
  console.log(`   -> Da luu thanh cong ${allLocal.length + heroImgs.length} anh nguoi mau Viet Nam vao frontend/images/`);

  const pick = (arr, i) => {
    const src = arr.length ? arr : allLocal;
    return src[i % src.length];
  };

  const byCat = {
    DM_DAM: damImgs,
    DM_VAYBODY: bodyImgs,
    DM_VAYNGAN: nganImgs,
    DM_AO: aoImgs,
    DM_QUAN: quanImgs,
    DM_CHANVAY: cvImgs,
    DM_AOKHOAC: khoacImgs,
    DM_PHUKIEN: pkImgs,
  };

  const categories = [
    ['DM_DAM', 'Đầm', 'dam', pick(damImgs, 0), 1],
    ['DM_VAYBODY', 'Váy Body', 'vay-body', pick(bodyImgs, 0), 2],
    ['DM_VAYNGAN', 'Váy Ngắn', 'vay-ngan', pick(nganImgs, 0), 3],
    ['DM_AO', 'Áo', 'ao', pick(aoImgs, 0), 4],
    ['DM_QUAN', 'Quần', 'quan', pick(quanImgs, 0), 5],
    ['DM_CHANVAY', 'Chân Váy', 'chan-vay', pick(cvImgs, 0), 6],
    ['DM_AOKHOAC', 'Áo Khoác', 'ao-khoac', pick(khoacImgs, 0), 7],
    ['DM_PHUKIEN', 'Phụ Kiện', 'phu-kien', pick(pkImgs, 0), 8],
  ];

  const collections = [
    ['BST_01', 'MỘT MÙA THANH LỊCH', 'Thiết kế tối giản tôn dáng cho nàng công sở Việt hiện đại', pick(heroImgs, 0), 1, 1],
    ['BST_02', 'JASMINE BLOOMING', 'Cảm hứng từ những cánh hoa nhài nở rộ trong nắng sớm', pick(heroImgs, 1), 1, 2],
    ['BST_03', 'KHỞI — SPRING SUMMER', 'Nhẹ tênh, tinh khôi và đầy khí chất trong từng đường cắt', pick(heroImgs, 2), 1, 3],
    ['BST_04', 'CHẠM THU', 'Gam màu trung tính ấm áp từ dạ tweed và lụa cao cấp', pick(lookImgs, 0), 0, 4],
    ['BST_05', 'BẢN LĨNH DỊU DÀNG', 'Thanh lịch từ văn phòng đến những buổi tiệc tối', pick(lookImgs, 1), 0, 5],
    ['BST_06', 'GÓI GHÉM YÊU THƯƠNG', 'Những thiết kế mềm mại tôn đường cong cho khoảnh khắc đặc biệt', pick(lookImgs, 2), 0, 6],
  ];

  const catCursor = {};
  const imgByCode = {};
  const productRows = rawProducts.map((p) => {
    const [maSP, tenSP, maDM, maBST, giaGoc, giam, daBan, banChay, hangMoi, chatLieu, moTa] = p;
    const giaBan = Math.round((giaGoc * (100 - giam)) / 100 / 1000) * 1000;
    const idx = catCursor[maDM] || 0;
    catCursor[maDM] = idx + 1;
    const pool = byCat[maDM] && byCat[maDM].length ? byCat[maDM] : allLocal;
    const anhChinh = pool[idx % pool.length];
    const anhPhu = pool[(idx + 1) % pool.length];
    imgByCode[maSP] = anhChinh;
    return [maSP, tenSP, maDM, maBST, giaGoc, giam, giaBan, daBan, banChay, hangMoi, chatLieu, moTa, anhChinh, anhPhu];
  });

  const dbName = process.env.DB_NAME || 'jm_fashion';
  const conn = await mysql.createConnection({
    host: process.env.DB_HOST || 'localhost',
    port: Number(process.env.DB_PORT) || 3306,
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    multipleStatements: true,
    ...(process.env.DB_SSL === 'true' ? { ssl: { rejectUnauthorized: false } } : {}),
  });

  console.log('2. Da ket noi MySQL Aiven! Dang nap 44 san pham...');
  await conn.query(`CREATE DATABASE IF NOT EXISTS \`${dbName}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`);
  await conn.query(`USE \`${dbName}\``);

  const schemaSql = fs.readFileSync(path.join(__dirname, '../../../database/schema.sql'), 'utf8').replace(/^\uFEFF/, '');
  await conn.query(schemaSql);

  await conn.query('INSERT INTO DANHMUC (MaDM, TenDM, Slug, AnhDaiDien, ThuTu) VALUES ?', [categories]);
  await conn.query('INSERT INTO BOSUUTAP (MaBST, TenBST, MoTaNgan, AnhBanner, LaHero, ThuTu) VALUES ?', [collections]);
  await conn.query(
    'INSERT INTO SANPHAM (MaSP, TenSP, MaDM, MaBST, GiaGoc, PhanTramGiam, GiaBan, DaBan, LaBanChay, LaHangMoi, ChatLieu, MoTa, AnhChinh, AnhPhu) VALUES ?',
    [productRows]
  );

  const variantRows = [];
  rawProducts.forEach((p, idx) => {
    const maSP = p[0];
    const isAccessory = p[2] === 'DM_PHUKIEN';
    const colors = colorPalettes[idx % colorPalettes.length];
    const sizes = isAccessory ? ['FreeSize'] : ['S', 'M', 'L'];
    for (const [mau, hex] of colors) {
      for (const sz of sizes) {
        variantRows.push([maSP, mau, hex, sz, 15 + ((idx * 7) % 25)]);
      }
    }
  });
  await conn.query('INSERT INTO BIENTHE (MaSP, MauSac, MaMauHex, KichThuoc, SoLuongTon) VALUES ?', [variantRows]);

  const adminHash = await bcrypt.hash('Trong1408', 10);
  const custHash = await bcrypt.hash('123456', 10);
  await conn.query(
    'INSERT INTO TAIKHOAN (TenDangNhap, MatKhau, HoTen, Email, SoDienThoai, VaiTro) VALUES ?',
    [[
      ['bovacon', adminHash, 'Quản trị GIANG’S CLOSET', 'admin@GIANG’S CLOSET.vn', '0988123456', 'admin'],
      ['khachhang', custHash, 'Nguyễn Minh Anh', 'minhanh@gmail.com', '0912345678', 'customer'],
    ]]
  );

  await conn.query(
    'INSERT INTO DONHANG (MaDH, HoTenNguoiNhan, SoDienThoai, Email, DiaChiGiaoHang, GhiChu, PhuongThucTT, TrangThaiTT, TrangThaiDH, TongTien) VALUES ?',
    [[
      ['JM2026120501', 'Trần Thu Hà', '0912888999', 'thuha@gmail.com', 'Số 24 Phố Huế, Hai Bà Trưng, Hà Nội', 'Giao giờ hành chính', 'QR', 'DaThanhToan', 'HoanThanh', 1718000],
      ['JM2026120502', 'Lê Ngọc Linh', '0977555666', 'ngoclinh@gmail.com', '188 Cầu Giấy, Hà Nội', 'Gọi trước 15 phút', 'COD', 'ChuaThanhToan', 'DangGiao', 1013000],
      ['JM2026120503', 'Phạm Khánh Vy', '0904222333', 'khanhvy@gmail.com', '52 Nguyễn Trãi, Thanh Xuân, Hà Nội', '', 'QR', 'DaThanhToan', 'ChoXacNhan', 1297000],
    ]]
  );

  await conn.query(
    'INSERT INTO CHITIETDONHANG (MaDH, MaSP, TenSP, AnhChinh, MauSac, KichThuoc, DonGia, SoLuong) VALUES ?',
    [[
      ['JM2026120501', 'JM01', 'Đầm Party 2 dây tà vắt bung', imgByCode['JM01'], 'Kem Be', 'M', 1002000, 1],
      ['JM2026120501', 'JM25', 'Váy body ôm dáng cổ vuông tay dài tôn eo', imgByCode['JM25'], 'Đen Than', 'S', 716000, 1],
      ['JM2026120502', 'JM19', 'Áo Blazer dáng ngắn cổ đức rời tay dài', imgByCode['JM19'], 'Nâu Tây', 'M', 1013000, 1],
      ['JM2026120503', 'JM33', 'Váy ngắn dạ tweed phối cúc ngọc tiểu thư', imgByCode['JM33'], 'Trắng Ngà', 'M', 761000, 1],
      ['JM2026120503', 'JM32', 'Váy ngắn chữ A dáng babydoll cổ sen', imgByCode['JM32'], 'Kem Be', 'S', 581000, 1],
    ]]
  );

  const [[{ sp }]] = await conn.query('SELECT COUNT(*) AS sp FROM SANPHAM');
  const [[{ dm }]] = await conn.query('SELECT COUNT(*) AS dm FROM DANHMUC');
  const [[{ bt }]] = await conn.query('SELECT COUNT(*) AS bt FROM BIENTHE');

  console.log(`\nHOAN TAT CAP NHAT! Database '${dbName}' hien co:`);
  console.log(`- ${dm} danh muc (da them Vay Body & Vay Ngan)`);
  console.log(`- ${sp} san pham (12 Dam | 7 Vay Body | 7 Vay Ngan | 5 Ao | 4 Quan | 3 Chan Vay | 3 Ao Khoac | 3 Phu Kien)`);
  console.log(`- ${bt} bien the | Anh mau Viet Nam da luu trong frontend/images/`);
  await conn.end();
})().catch((err) => {
  console.error('LOI CAP NHAT:', err.message);
  process.exit(1);
});