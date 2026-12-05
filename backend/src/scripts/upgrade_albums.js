const fs = require('fs');
const path = require('path');
const mysql = require('mysql2/promise');
require('dotenv').config({ path: path.join(__dirname, '../../.env') });

const IMG_DIR = path.join(__dirname, '../../../frontend/images');

const albumDefinitions = [
  {
    maBST: 'BST_01',
    tenBST: 'MỘT MÙA THANH LỊCH',
    ngayDang: '25-11-2026',
    moTaNgan: 'Bộ sưu tập Thu Đông mang tinh thần cổ điển giao thoa nét phóng khoáng thành thị',
    anhBanner: 'https://pos.nvncdn.com/790194-223281/bn/20261125_xDNBGszw.jpg?v=1795591796',
    prefixes: ['khoac_', 'dam_', 'ngan_', 'look_'],
    noiDung: `
      <p class="alb-lead"><em>Có những vẻ đẹp không cần phô trương, mà được tạo nên từ sự tinh tế trong từng đường nét và cách lựa chọn trang phục. Bộ sưu tập Thu Đông "Một Mùa Thanh Lịch" chính là câu chuyện về người phụ nữ hiện đại mang tinh thần cổ điển, tự tin thể hiện cá tính qua những bản phối thời trang đầy cảm hứng. Không giới hạn trong những quy chuẩn truyền thống, BST "Một Mùa Thanh Lịch" là sự giao thoa hoàn hảo giữa nét nữ tính mềm mại và tinh thần phóng khoáng của thời trang thành thị. Mỗi thiết kế đều được chăm chút tỉ mỉ về phom dáng và chất liệu nhằm tôn vinh khí chất riêng của phái đẹp.</em></p>
      <p><strong>Thời trang Thu Đông</strong> trong bộ sưu tập lần này ưu tiên bảng màu trung tính giàu chiều sâu, dễ dàng ứng dụng trong nhiều hoàn cảnh từ công sở đến dạo phố:</p>
      <ul class="alb-bullets">
        <li><strong>Sắc thái chủ đạo:</strong> Sự hòa quyện giữa các gam màu kem, ivory, beige, nâu chocolate và đen kinh điển mang lại cảm giác ấm áp, trang nhã và không bao giờ lỗi mốt.</li>
        <li><strong>Phụ kiện hoàn thiện diện mạo:</strong> Tổng thể trang phục trở nên cuốn hút và chuẩn mực hơn khi kết hợp cùng mũ beret cổ điển, khăn quàng giữ ấm và những đôi boots cao cổ thời thượng.</li>
      </ul>
      <p>Khi thanh lịch không chỉ là phong cách, mà còn là dấu ấn của người phụ nữ hiện đại. Khám phá ngay trọn bộ thiết kế trong BST "Một Mùa Thanh Lịch" để định hình phong cách riêng của bạn trong mùa Thu Đông năm nay</p>
    `,
  },
  {
    maBST: 'BST_02',
    tenBST: 'GÓI GHÉM YÊU THƯƠNG',
    ngayDang: '10-11-2026',
    moTaNgan: 'Những thiết kế mềm mại, ấm áp dành cho mùa lễ hội và sum vầy cuối năm',
    anhBanner: 'https://pos.nvncdn.com/790194-223281/bn/20261110_ZXcwfV8l.jpg?v=1794297711',
    prefixes: ['dam_', 'body_', 'look_'],
    noiDung: `
      <p class="alb-lead"><em>Cuối năm là khoảng thời gian tuyệt vời nhất để tạm gác lại những bộn bề và trao gửi yêu thương đến những người trân quý. Bộ sưu tập "Gói Ghém Yêu Thương" tôn vinh vẻ đẹp đằm thắm, dịu dàng của người phụ nữ Việt qua những đường cắt chiết eo chuẩn mực và chất liệu mềm mịn như lụa, tơ và dạ tweed cao cấp.</em></p>
      <p><strong>Cảm hứng lễ hội &amp; sum vầy</strong> được truyền tải trọn vẹn qua bảng màu giàu cảm xúc:</p>
      <ul class="alb-bullets">
        <li><strong>Sắc thái chủ đạo:</strong> Tông trắng ngà, đỏ rượu vang, kem bơ và vàng champagne ấm áp, giúp nàng tỏa sáng tinh tế trong mọi buổi tiệc cuối năm và dịp gặp gỡ gia đình.</li>
        <li><strong>Phụ kiện hoàn thiện diện mạo:</strong> Phối cùng túi xách phom hộp tối giản, hoa tai ngọc trai và giày mũi nhọn để hoàn thiện vẻ ngoài thanh tao, sang trọng.</li>
      </ul>
      <p>Khám phá trọn bộ thiết kế trong BST "Gói Ghém Yêu Thương" để lưu giữ những khoảnh khắc ngọt ngào nhất mùa lễ hội này</p>
    `,
  },
  {
    maBST: 'BST_03',
    tenBST: 'CHẠM THU',
    ngayDang: '23-10-2026',
    moTaNgan: 'Bản giao hưởng lãng mạn giữa dạ tweed, kaki cổ điển và hơi gió thu se lạnh',
    anhBanner: 'https://pos.nvncdn.com/790194-223281/bn/20261023_Sk5mlbi2.jpg?v=1792719556',
    prefixes: ['khoac_', 'ngan_', 'cv_', 'quan_'],
    noiDung: `
      <p class="alb-lead"><em>Khi những cơn gió heo may đầu mùa khẽ ghé qua phố, cũng là lúc tủ đồ cần một làn gió mới ấm áp nhưng vẫn giữ trọn nét nhẹ nhàng. BST "Chạm Thu" ra đời với những bản phối layer thông minh giữa áo khoác dáng ngắn, chân váy chữ A và sơ mi cổ nơ cổ điển.</em></p>
      <p><strong>Phong cách giao mùa linh hoạt</strong> giúp nàng tự tin biến hóa từ công sở đến những buổi dạo phố chiều thu:</p>
      <ul class="alb-bullets">
        <li><strong>Sắc thái chủ đạo:</strong> Nâu hạt dẻ, camel, ghi xám và kem sữa mang đậm hơi thở mùa thu châu Âu cổ điển.</li>
        <li><strong>Phụ kiện hoàn thiện diện mạo:</strong> Kết hợp thắt lưng da bản mảnh, tất cao cổ và túi da mềm tạo điểm nhấn đầy chất thơ.</li>
      </ul>
      <p>Cảm nhận nhịp điệu dịu dàng của mùa thu cùng những thiết kế mới nhất trong BST "Chạm Thu"</p>
    `,
  },
  {
    maBST: 'BST_04',
    tenBST: 'HẸN EM!',
    ngayDang: '02-10-2026',
    moTaNgan: 'Nữ tính, quyến rũ và nổi bật cho những buổi hẹn hò và tiệc tối lãng mạn',
    anhBanner: 'https://pos.nvncdn.com/790194-223281/bn/20261002_pcrT7q5A.jpg?v=1790907951',
    prefixes: ['body_', 'dam_', 'ngan_'],
    noiDung: `
      <p class="alb-lead"><em>"Hẹn Em!" là lời nhắn gửi đầy ngọt ngào dành cho những khoảnh khắc nàng muốn mình thật rạng rỡ và cuốn hút. Tập trung vào những đường cắt ôm dáng tinh tế, phom váy body tôn đường cong và đầm dự tiệc bay bổng, bộ sưu tập giúp mỗi lần xuất hiện của bạn đều trở thành tâm điểm.</em></p>
      <p><strong>Điểm nhấn thiết kế dự tiệc</strong> vừa gợi cảm vừa giữ trọn sự tinh tế chuẩn mực:</p>
      <ul class="alb-bullets">
        <li><strong>Sắc thái chủ đạo:</strong> Đen huyền bí, hồng phấn ngọt ngào, trắng kem và ánh satin bắt sáng nhẹ dưới ánh đèn tiệc tối.</li>
        <li><strong>Phụ kiện hoàn thiện diện mạo:</strong> Đi kèm clutch cầm tay, vòng cổ mảnh và sandals quai mảnh để tôn trọn đôi chân thon gọn.</li>
      </ul>
      <p>Sẵn sàng cho mọi cuộc hẹn đáng nhớ cùng trọn bộ thiết kế trong BST "Hẹn Em!"</p>
    `,
  },
  {
    maBST: 'BST_05',
    tenBST: 'CHỚM THU',
    ngayDang: '25-09-2026',
    moTaNgan: 'Thanh thoát, trẻ trung với những bản phối váy ngắn và áo kiểu điệu đà',
    anhBanner: 'https://pos.nvncdn.com/790194-223281/bn/20260925_xFSI2Nnc.jpg?v=1790318209',
    prefixes: ['ngan_', 'ao_', 'cv_'],
    noiDung: `
      <p class="alb-lead"><em>Khoảnh khắc giao mùa luôn mang theo cảm xúc nhẹ bẫng và tươi mới. BST "Chớm Thu" khắc họa hình ảnh cô gái thành thị tràn đầy năng lượng qua những thiết kế váy ngắn chữ A hack dáng, áo kiểu cổ sen đính cúc ngọc và chất liệu cotton tuytsi đứng phom.</em></p>
      <p><strong>Tính ứng dụng cao cho ngày dài năng động</strong> từ giảng đường, văn phòng đến quán cà phê cuối tuần:</p>
      <ul class="alb-bullets">
        <li><strong>Sắc thái chủ đạo:</strong> Kem be sáng, xanh pastel dịu mắt, trắng tinh khôi và nâu nhạt dễ phối đồ.</li>
        <li><strong>Phụ kiện hoàn thiện diện mạo:</strong> Mix cùng giày Mary Jane, kẹp tóc nơ lụa và túi kẹp nách trẻ trung.</li>
      </ul>
      <p>Làm mới tủ đồ giao mùa ngay hôm nay với những thiết kế ngọt ngào trong BST "Chớm Thu"</p>
    `,
  },
  {
    maBST: 'BST_06',
    tenBST: 'BẢN LĨNH DỊU DÀNG',
    ngayDang: '05-09-2026',
    moTaNgan: 'Khí chất người phụ nữ công sở hiện đại: mạnh mẽ trong phom dáng, mềm mại ở chất liệu',
    anhBanner: 'https://pos.nvncdn.com/790194-223281/bn/20260905_1ueEhUrA.jpg?v=1788615046',
    prefixes: ['quan_', 'ao_', 'khoac_', 'cv_'],
    noiDung: `
      <p class="alb-lead"><em>Người phụ nữ hiện đại không cần đánh đổi sự nữ tính để khẳng định bản lĩnh. BST "Bản Lĩnh Dịu Dàng" kết hợp phom áo blazer sắc nét, quần âu ống suông cạp cao và đầm công sở chiết eo, mang lại diện mạo chuyên nghiệp nhưng vẫn đầy mềm mại, cuốn hút.</em></p>
      <p><strong>Chuẩn mực thời trang công sở cao cấp</strong> được chăm chút từ đường ly đến chất vải ít nhăn:</p>
      <ul class="alb-bullets">
        <li><strong>Sắc thái chủ đạo:</strong> Đen than quyền lực, trắng ngà thanh lịch, nâu tây và xanh navy chuyên nghiệp.</li>
        <li><strong>Phụ kiện hoàn thiện diện mạo:</strong> Kết hợp đồng hồ dây mảnh, túi tote công sở và giày gót nhọn tối giản.</li>
      </ul>
      <p>Khẳng định phong thái tự tin mỗi ngày đi làm cùng trọn bộ BST "Bản Lĩnh Dịu Dàng"</p>
    `,
  },
  {
    maBST: 'BST_07',
    tenBST: 'KHỞI',
    ngayDang: '31-07-2026',
    moTaNgan: 'Khởi đầu mới đầy cảm hứng với phom dáng tối giản và chất liệu thoáng nhẹ',
    anhBanner: 'https://pos.nvncdn.com/790194-223281/bn/20260731_UCvi7Gif.jpg?v=1785486075',
    prefixes: ['ao_', 'quan_', 'dam_'],
    noiDung: `
      <p class="alb-lead"><em>"Khởi" đánh dấu tinh thần tối giản đầy phóng khoáng — nơi những thiết kế không cầu kỳ nhưng luôn tạo nên sức hút bền bỉ. Chất liệu linen pha lụa và cotton poplin thoáng mát giúp nàng tận hưởng cảm giác dễ chịu trong mọi hoạt động thường nhật.</em></p>
      <p><strong>Tinh thần tối giản hiện đại</strong> đề cao sự thoải mái và tôn dáng tự nhiên:</p>
      <ul class="alb-bullets">
        <li><strong>Sắc thái chủ đạo:</strong> Trắng tinh khôi, be cát, xanh bạc hà và ghi sáng mang lại cảm giác mát lành.</li>
        <li><strong>Phụ kiện hoàn thiện diện mạo:</strong> Phối cùng khăn lụa buộc cổ, kính mát gọng mảnh và túi đeo vai nhẹ nhàng.</li>
      </ul>
      <p>Khám phá những thiết kế tinh giản đầy khí chất trong BST "Khởi"</p>
    `,
  },
  {
    maBST: 'BST_08',
    tenBST: 'Ý NIỆM NGỌT NGÀO',
    ngayDang: '18-06-2026',
    moTaNgan: 'Nét tiểu thư trong trẻo qua chi tiết bèo nhún, tay bồng và nơ cổ tinh xảo',
    anhBanner: 'https://pos.nvncdn.com/790194-223281/bn/20260618_47fWpvsE.jpg?v=1781778706',
    prefixes: ['dam_', 'ngan_', 'ao_'],
    noiDung: `
      <p class="alb-lead"><em>Lấy cảm hứng từ vẻ đẹp trong trẻo như nắng sớm, BST "Ý Niệm Ngọt Ngào" đưa các chi tiết tay bồng mềm mại, xếp ly eo và đính nơ thủ công trở thành điểm nhấn chủ đạo, tôn lên nét yêu kiều rất riêng của phái đẹp.</em></p>
      <p><strong>Dấu ấn lãng mạn</strong> dành cho những ngày dạo phố, trà chiều hay dự tiệc nhẹ:</p>
      <ul class="alb-bullets">
        <li><strong>Sắc thái chủ đạo:</strong> Hồng phấn pastel, trắng sữa, kem vani và họa tiết hoa nhí dịu nhẹ.</li>
        <li><strong>Phụ kiện hoàn thiện diện mạo:</strong> Nâng tầm phong cách cùng giày búp bê mũi nhọn và túi xách mini thanh lịch.</li>
      </ul>
      <p>Chạm vào vẻ đẹp dịu ngọt đầy nữ tính cùng các thiết kế trong BST "Ý Niệm Ngọt Ngào"</p>
    `,
  },
  {
    maBST: 'BST_09',
    tenBST: 'JASMINE BLOOMING',
    ngayDang: '20-04-2026',
    moTaNgan: 'Cảm hứng từ cánh hoa nhài tinh khôi nở rộ trong nắng sớm mùa hạ',
    anhBanner: 'https://pos.nvncdn.com/790194-223281/bn/20260420_OWBfnqcc.jpg?v=1776670233',
    prefixes: ['dam_', 'body_', 'ao_'],
    noiDung: `
      <p class="alb-lead"><em>Như những cánh hoa nhài tinh khôi bung nở đón nắng mai, BST "Jasmine Blooming" mang đến nguồn năng lượng thanh khiết và rạng rỡ. Các thiết kế sử dụng tơ organza, voan lụa hai lớp tạo độ bay bổng tự nhiên theo từng bước chân.</em></p>
      <p><strong>Vẻ đẹp bay bổng mùa Xuân Hè</strong> tôn vinh nét mềm mại và khí chất thanh tao:</p>
      <ul class="alb-bullets">
        <li><strong>Sắc thái chủ đạo:</strong> Trắng hoa nhài, vàng bơ, xanh thiên thanh và hồng đào tươi tắn.</li>
        <li><strong>Phụ kiện hoàn thiện diện mạo:</strong> Kết hợp mũ cói rộng vành, khăn lụa họa tiết hoa và khuyên tai ngọc trai.</li>
      </ul>
      <p>Tỏa sáng rạng ngời trong từng khoảnh khắc cùng BST "Jasmine Blooming"</p>
    `,
  },
  {
    maBST: 'BST_10',
    tenBST: 'CHUYỆN NHẸ TÊNH',
    ngayDang: '20-04-2026',
    moTaNgan: 'Những thiết kế tự do, thoải mái cho kỳ nghỉ và ngày cuối tuần thảnh thơi',
    anhBanner: 'https://pos.nvncdn.com/790194-223281/bn/20260420_ByalOZ9u.jpg?v=1776670403',
    prefixes: ['ngan_', 'dam_', 'quan_'],
    noiDung: `
      <p class="alb-lead"><em>"Chuyện Nhẹ Tênh" là lời mời gọi bạn thả lỏng nhịp sống và tận hưởng những ngày nghỉ thật trọn vẹn. Phom váy suông nhẹ, đầm maxi hai tầng và áo kiểu thoáng mát giúp mọi chuyến đi đều tràn đầy cảm hứng.</em></p>
      <p><strong>Phong cách resort &amp; dạo phố</strong> đề cao sự tự nhiên và bay bổng:</p>
      <ul class="alb-bullets">
        <li><strong>Sắc thái chủ đạo:</strong> Kem sáng, xanh biển dịu, trắng mây và sắc be tự nhiên dễ lên hình.</li>
        <li><strong>Phụ kiện hoàn thiện diện mạo:</strong> Hoàn thiện set đồ bằng kính râm, túi cói hoặc sandals đế bệt tinh tế.</li>
      </ul>
      <p>Gói trọn cảm giác tự do trong từng thiết kế của BST "Chuyện Nhẹ Tênh"</p>
    `,
  },
];

// 22 sản phẩm mới phù hợp trực tiếp cho từng bộ sưu tập (đặc biệt 4 mẫu Thu Đông chuẩn ảnh BST Một Mùa Thanh Lịch)
const themedProducts = [
  // BST_01: MỘT MÙA THANH LỊCH (4 mẫu đúng trang phục trong ảnh lookbook)
  ['ML01', 'Áo choàng Cape dạ lông cừu trắng Ivory thanh lịch', 'DM_AOKHOAC', 'BST_01', 1690000, 10, 318, 1, 1, 'Dạ lông cừu Úc 2 lớp', 'Thiết kế áo choàng cape phủ vai sang trọng kết hợp phom đầm midi trắng ivory chiết eo đai da đen chuẩn quý cô cổ điển.'],
  ['ML02', 'Áo khoác da nâu Chocolate cổ lông phối váy trắng', 'DM_AOKHOAC', 'BST_01', 1550000, 15, 296, 1, 1, 'Da PU cao cấp lót lụa', 'Gam nâu chocolate thời thượng phối cổ lông trắng kem nổi bật, dễ dàng khoác ngoài đầm dài hoặc chân váy xếp ly mùa Thu Đông.'],
  ['ML03', 'Set áo khoác dạ Tweed hồng phấn viền lông tiểu thư', 'DM_AOKHOAC', 'BST_01', 1490000, 10, 342, 1, 1, 'Dạ Tweed mềm phối lông mịn', 'Cổ và cổ tay phối lông trắng mềm mại kèm hàng cúc bọc thanh lịch, phối chân váy ngắn đồng màu cực kỳ tôn dáng.'],
  ['ML04', 'Đầm dạ midi cổ đức thắt đai da đen cổ điển', 'DM_DAM', 'BST_01', 1190000, 10, 284, 1, 1, 'Tuytsi dạ mỏng giữ ấm', 'Phom chữ A dài qua gối thanh nhã, tặng kèm thắt lưng da đen bản mảnh giúp tạo tỷ lệ vòng eo hoàn hảo.'],

  // BST_02: GÓI GHÉM YÊU THƯƠNG
  ['ML05', 'Đầm dạ tiệc đỏ rượu vang cổ tim xếp ly eo', 'DM_DAM', 'BST_02', 1150000, 10, 267, 1, 1, 'Tuytsi lụa cao cấp', 'Sắc đỏ rượu vang tôn da rạng rỡ, phần cổ tim tinh tế cùng tùng xòe mềm mại cho tiệc cuối năm.'],
  ['ML06', 'Váy body nhung ánh champagne tay dài lễ hội', 'DM_VAYBODY', 'BST_02', 945000, 15, 241, 0, 1, 'Nhung thun mềm mịn', 'Ôm nhẹ theo đường cong cơ thể, chất nhung mềm giữ ấm nhẹ và bắt sáng sang trọng dưới ánh đèn.'],

  // BST_03: CHẠM THU
  ['ML07', 'Áo khoác Blazer dạ kẻ nâu hạt dẻ hai hàng khuy', 'DM_AOKHOAC', 'BST_03', 1290000, 15, 253, 1, 1, 'Dạ kẻ Hàn Quốc', 'Phom blazer đứng vai cổ điển, tông nâu hạt dẻ dễ phối cùng áo len cổ lọ và chân váy ngắn.'],
  ['ML08', 'Váy ngắn dạ kẻ chữ A phối thắt lưng bản nhỏ', 'DM_VAYNGAN', 'BST_03', 685000, 10, 279, 0, 1, 'Dạ mỏng có lớp lót', 'Phom ngắn trẻ trung kết hợp họa tiết thu cổ điển, hack chiều cao hiệu quả khi đi cùng boots cao cổ.'],

  // BST_04: HẸN EM!
  ['ML09', 'Váy body trễ vai satin đen ôm dáng dự tiệc', 'DM_VAYBODY', 'BST_04', 965000, 10, 314, 1, 1, 'Satin lụa co giãn nhẹ', 'Đường cắt trễ vai khoe bờ vai mảnh mai, phom body chiết eo tinh xảo cho buổi hẹn tối lãng mạn.'],
  ['ML10', 'Đầm dự tiệc hai dây đính hoa 3D bản vai', 'DM_DAM', 'BST_04', 1180000, 15, 262, 1, 1, 'Tơ Organza phối lót lụa', 'Chi tiết hoa 3D thủ công tinh tế tạo vẻ kiêu kỳ và nổi bật trong mọi không gian tiệc.'],

  // BST_05: CHỚM THU
  ['ML11', 'Váy ngắn cổ sen viền ren tay phồng ngọt ngào', 'DM_VAYNGAN', 'BST_05', 695000, 10, 298, 1, 1, 'Cotton tuytsi thoáng nhẹ', 'Thiết kế mang đậm nét tiểu thư mùa chớm thu, che khuyết điểm bắp tay và tạo hiệu ứng chân dài.'],
  ['ML12', 'Áo kiểu sơ mi cổ nơ bản nhỏ màu kem bơ', 'DM_AO', 'BST_05', 595000, 10, 245, 0, 1, 'Lụa tơ mềm ít nhăn', 'Gam kem bơ dịu mắt, dây nơ cổ linh hoạt thắt nơ hoặc thả rủ đầy duyên dáng.'],

  // BST_06: BẢN LĨNH DỊU DÀNG
  ['ML13', 'Quần âu ống đứng cạp cao phối khuy vàng', 'DM_QUAN', 'BST_06', 725000, 10, 289, 1, 1, 'Tuytsi đứng phom cao cấp', 'Đường ly giữa sắc nét kéo dài đôi chân, mang lại phong thái tự tin chuẩn công sở hiện đại.'],
  ['ML14', 'Đầm công sở cổ vest chiết eo tôn dáng', 'DM_DAM', 'BST_06', 995000, 15, 276, 1, 1, 'Tuytsi 2 lớp ít nhăn', 'Sự kết hợp giữa cổ vest quyền lực và tùng váy chữ A mềm mại cho ngày làm việc đầy cảm hứng.'],

  // BST_07: KHỞI
  ['ML15', 'Áo sơ mi linen cổ trụ dáng suông tối giản', 'DM_AO', 'BST_07', 545000, 10, 234, 0, 1, 'Linen bột cao cấp', 'Chất vải thoáng mát thấm hút tốt, phom dáng tối giản dễ dàng kết hợp cùng mọi kiểu quần và chân váy.'],
  ['ML16', 'Đầm suông linen thắt eo dây rút tự nhiên', 'DM_DAM', 'BST_07', 845000, 15, 219, 0, 1, 'Linen lụa mềm rủ', 'Nhẹ tênh, thoải mái cả ngày dài với chi tiết dây rút tùy chỉnh độ ôm eo linh hoạt.'],

  // BST_08: Ý NIỆM NGỌT NGÀO
  ['ML17', 'Đầm xòe tiểu thư tay bồng xếp tầng cổ vuông', 'DM_DAM', 'BST_08', 925000, 10, 288, 1, 1, 'Voan tơ 2 lớp cao cấp', 'Cổ vuông thanh thoát kết hợp thân váy xếp tầng bay bổng mang vẻ ngọt ngào cổ điển.'],
  ['ML18', 'Váy ngắn babydoll phối nơ ngực màu hồng phấn', 'DM_VAYNGAN', 'BST_08', 655000, 15, 263, 0, 1, 'Cotton lụa Hàn Quốc', 'Sắc hồng phấn trong trẻo cùng chi tiết nơ nhỏ tinh tế trước ngực cực kỳ tôn nét trẻ trung.'],

  // BST_09: JASMINE BLOOMING
  ['ML19', 'Đầm hoa nhài trắng cổ V tùng xòe mùa hạ', 'DM_DAM', 'BST_09', 965000, 10, 305, 1, 1, 'Tơ Organza ánh mịn', 'Lấy cảm hứng từ cánh hoa nhài tinh khôi, phần tùng váy xòe rủ tạo chuyển động uyển chuyển.'],
  ['ML20', 'Áo kiểu voan tơ vai bèo nhún dáng ngắn', 'DM_AO', 'BST_09', 565000, 10, 247, 0, 1, 'Voan tơ mềm nhẹ', 'Bèo nhún mảnh chạy dọc bờ vai tạo cảm giác mềm mại, dễ phối cùng chân váy xếp ly hoặc quần cạp cao.'],

  // BST_10: CHUYỆN NHẸ TÊNH
  ['ML21', 'Đầm maxi hai dây tà xòe thoáng mát dạo biển', 'DM_DAM', 'BST_10', 895000, 15, 271, 1, 1, 'Voan lụa thoáng nhẹ', 'Phom maxi bay bổng, gam màu sáng ăn ảnh cho mọi chuyến du lịch và kỳ nghỉ cuối tuần.'],
  ['ML22', 'Váy ngắn cổ Yếm hở vai dáng chữ A năng động', 'DM_VAYNGAN', 'BST_10', 645000, 10, 238, 0, 1, 'Linen mềm ít nhăn', 'Thiết kế trẻ trung phóng khoáng, dễ diện trong những ngày dạo phố nắng đẹp.'],
];

const palettes = [
  [['Trắng Ivory', '#F5F2EB'], ['Đen Kinh Điển', '#181818']],
  [['Nâu Chocolate', '#5C3A28'], ['Kem Be', '#E6DBC9']],
  [['Hồng Phấn', '#F2D7DC'], ['Trắng Kem', '#F7F4EE']],
  [['Đỏ Rượu', '#7A1F2B'], ['Đen Than', '#1C1C1C']],
];

(async () => {
  const localFiles = fs.existsSync(IMG_DIR)
    ? fs.readdirSync(IMG_DIR).filter((f) => /\.(jpg|jpeg|png|webp)$/i.test(f) && !f.startsWith('hero_'))
    : [];

  const pickGallery = (prefixes, seedOffset) => {
    const matched = localFiles.filter((f) => prefixes.some((pf) => f.startsWith(pf)));
    const pool = matched.length >= 8 ? matched : [...matched, ...localFiles.filter((f) => !matched.includes(f))];
    const result = [];
    for (let i = 0; i < 8; i++) {
      if (pool.length) result.push(`/images/${pool[(seedOffset + i) % pool.length]}`);
    }
    return result;
  };

  const pickProductImg = (maDM, idx) => {
    const map = {
      DM_DAM: 'dam_',
      DM_VAYBODY: 'body_',
      DM_VAYNGAN: 'ngan_',
      DM_AO: 'ao_',
      DM_QUAN: 'quan_',
      DM_CHANVAY: 'cv_',
      DM_AOKHOAC: 'khoac_',
    };
    const pf = map[maDM] || 'dam_';
    const pool = localFiles.filter((f) => f.startsWith(pf));
    const src = pool.length ? pool : localFiles;
    return src.length ? `/images/${src[idx % src.length]}` : '/images/dam_01.jpg';
  };

  const conn = await mysql.createConnection({
    host: process.env.DB_HOST || 'localhost',
    port: Number(process.env.DB_PORT) || 3306,
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    database: process.env.DB_NAME || 'jm_fashion',
    ...(process.env.DB_SSL === 'true' ? { ssl: { rejectUnauthorized: false } } : {}),
  });

  // 1. Thêm các cột NgayDang, NoiDung, AnhGallery cho BOSUUTAP nếu chưa có
  const [cols] = await conn.query('SHOW COLUMNS FROM BOSUUTAP');
  const colSet = new Set(cols.map((c) => c.Field));
  if (!colSet.has('NgayDang')) await conn.query("ALTER TABLE BOSUUTAP ADD COLUMN NgayDang VARCHAR(30) DEFAULT ''");
  if (!colSet.has('NoiDung')) await conn.query('ALTER TABLE BOSUUTAP ADD COLUMN NoiDung LONGTEXT');
  if (!colSet.has('AnhGallery')) await conn.query('ALTER TABLE BOSUUTAP ADD COLUMN AnhGallery LONGTEXT');

  // 2. Cập nhật cả 10 bộ sưu tập
  for (let i = 0; i < albumDefinitions.length; i++) {
    const a = albumDefinitions[i];
    const gallery = pickGallery(a.prefixes, i * 3);
    await conn.query(
      `INSERT INTO BOSUUTAP (MaBST, TenBST, MoTaNgan, AnhBanner, LaHero, ThuTu, NgayDang, NoiDung, AnhGallery)
       VALUES (?, ?, ?, ?, 1, ?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE
         TenBST = VALUES(TenBST),
         MoTaNgan = VALUES(MoTaNgan),
         AnhBanner = VALUES(AnhBanner),
         LaHero = 1,
         ThuTu = VALUES(ThuTu),
         NgayDang = VALUES(NgayDang),
         NoiDung = VALUES(NoiDung),
         AnhGallery = VALUES(AnhGallery)`,
      [a.maBST, a.tenBST, a.moTaNgan, a.anhBanner, i + 1, a.ngayDang, a.noiDung.trim(), JSON.stringify(gallery)]
    );
  }

  // 3. Thêm 22 sản phẩm theo đúng chủ đề của 10 bộ sưu tập
  for (let i = 0; i < themedProducts.length; i++) {
    const [maSP, tenSP, maDM, maBST, giaGoc, giam, daBan, banChay, hangMoi, chatLieu, moTa] = themedProducts[i];
    const giaBan = Math.round((giaGoc * (100 - giam)) / 100 / 1000) * 1000;
    const anhChinh = pickProductImg(maDM, i + 1);
    const anhPhu = pickProductImg(maDM, i + 3);

    await conn.query(
      `INSERT INTO SANPHAM
       (MaSP, TenSP, MaDM, MaBST, GiaGoc, PhanTramGiam, GiaBan, DaBan, LaBanChay, LaHangMoi, ChatLieu, MoTa, AnhChinh, AnhPhu)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE
         TenSP = VALUES(TenSP),
         MaDM = VALUES(MaDM),
         MaBST = VALUES(MaBST),
         GiaGoc = VALUES(GiaGoc),
         PhanTramGiam = VALUES(PhanTramGiam),
         GiaBan = VALUES(GiaBan),
         ChatLieu = VALUES(ChatLieu),
         MoTa = VALUES(MoTa)`,
      [maSP, tenSP, maDM, maBST, giaGoc, giam, giaBan, daBan, banChay, hangMoi, chatLieu, moTa, anhChinh, anhPhu]
    );

    const [[{ cnt }]] = await conn.query('SELECT COUNT(*) AS cnt FROM BIENTHE WHERE MaSP = ?', [maSP]);
    if (cnt === 0) {
      const colors = palettes[i % palettes.length];
      const rows = [];
      for (const [m, hex] of colors) {
        for (const sz of ['S', 'M', 'L']) rows.push([maSP, m, hex, sz, 20]);
      }
      await conn.query('INSERT INTO BIENTHE (MaSP, MauSac, MaMauHex, KichThuoc, SoLuongTon) VALUES ?', [rows]);
    }
  }

  const [[{ spCnt }]] = await conn.query('SELECT COUNT(*) AS spCnt FROM SANPHAM');
  const [[{ bstCnt }]] = await conn.query('SELECT COUNT(*) AS bstCnt FROM BOSUUTAP');
  console.log(`HOAN TAT NANG CAP! Hien co ${bstCnt} Album/Bo suu tap va ${spCnt} san pham tren MySQL Aiven.`);
  await conn.end();
})().catch((err) => {
  console.error('LOI NANG CAP ALBUM:', err.message);
  process.exit(1);
});