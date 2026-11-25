// ============================================================
// HSE COMMAND CENTER — HỆ THỐNG QUẢN TRỊ AN TOÀN CÔNG TRƯỜNG
// Quy trình: Nhật ký trong ngày -> HSE Tổng hợp -> TVGS Duyệt & Xuất PDF
// ============================================================

function onOpen() {
  SpreadsheetApp.getUi()
    .createMenu('🛡️ Quản trị HSE')
    .addItem('1. Mở HSE Command Center', 'moDashboardTrongSheet')
    .addSeparator()
    .addItem('2. Khởi tạo / Cập nhật 5 bảng dữ liệu & Drive', 'khoiTaoHeThongAnToan')
    .addToUi();
}

function doGet() {
  return HtmlService.createTemplateFromFile('index')
    .evaluate()
    .setTitle('HSE Command Center — Quản trị An toàn Công trường')
    .addMetaTag('viewport', 'width=device-width, initial-scale=1')
    .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL);
}

function moDashboardTrongSheet() {
  const html = HtmlService.createTemplateFromFile('index')
    .evaluate()
    .setWidth(1360)
    .setHeight(820);
  SpreadsheetApp.getUi().showModalDialog(html, 'HSE Command Center — Quản trị An toàn Công trường');
}

// ============================================================
// 1. KHỞI TẠO 5 BẢNG DỮ LIỆU CHUẨN & THƯ MỤC DRIVE
// ============================================================
function khoiTaoHeThongAnToan() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const ssFile = DriveApp.getFileById(ss.getId());
  const parents = ssFile.getParents();
  const parentFolder = parents.hasNext() ? parents.next() : DriveApp.getRootFolder();

  const folderAnh = layHoacTaoThuMuc(parentFolder, "01_HinhAnh");
  const folderPDF = layHoacTaoThuMuc(parentFolder, "02_BaoCao_PDF");
  const emailHienTai = Session.getActiveUser().getEmail() || "tvgs@dspcons.vn";
  const now = new Date();
  const tuanHienTai = tinhTuanHienTai(now);

  const cauTruc = {
    "DanhMuc": {
      headers: ["Ma_DM", "Loai_DM", "Gia_Tri", "Trang_Thai"],
      samples: [
        // Đơn vị được yêu cầu phản hồi
        ["DV01", "Đơn vị phản hồi", "VICONS - Thi công Xây dựng", "Đang dùng"],
        ["DV02", "Đơn vị phản hồi", "Thầu phụ Cơ điện (MEP)", "Đang dùng"],
        ["DV03", "Đơn vị phản hồi", "Thầu chỉ định CĐT - Nhôm kính", "Đang dùng"],
        ["DV04", "Đơn vị phản hồi", "Thầu chỉ định CĐT - Thang máy & PCCC", "Đang dùng"],
        ["DV05", "Đơn vị phản hồi", "Ban An toàn (HSE) Tổng thầu", "Đang dùng"],
        // Khu vực (Zone)
        ["ZN01", "Khu vực", "ZONE 1", "Đang dùng"],
        ["ZN02", "Khu vực", "ZONE 2", "Đang dùng"],
        ["ZN03", "Khu vực", "ZONE 3", "Đang dùng"],
        ["ZN04", "Khu vực", "ALL SITE", "Đang dùng"],
        // Vị trí (Tầng)
        ["VT01", "Vị trí", "BF1 (Hầm 1)", "Đang dùng"],
        ["VT02", "Vị trí", "Sàn GF (Trệt)", "Đang dùng"],
        ["VT03", "Vị trí", "Sàn 2F", "Đang dùng"],
        ["VT04", "Vị trí", "Sàn 3F", "Đang dùng"],
        ["VT05", "Vị trí", "Sàn 4F", "Đang dùng"],
        ["VT06", "Vị trí", "Khu vực Cổng & Hàng rào", "Đang dùng"],
        // Hạng mục an toàn
        ["HM01", "Hạng mục", "Làm việc trên cao & Giàn giáo", "Đang dùng"],
        ["HM02", "Hạng mục", "Điện thi công tạm", "Đang dùng"],
        ["HM03", "Hạng mục", "Bảo hộ lao động (PPE)", "Đang dùng"],
        ["HM04", "Hạng mục", "Che chắn lỗ mở & Lan can", "Đang dùng"],
        ["HM05", "Hạng mục", "Thiết bị nâng & Cẩu tháp", "Đang dùng"],
        ["HM06", "Hạng mục", "Vệ sinh môi trường & PCCC", "Đang dùng"]
      ]
    },
    "Users": {
      headers: ["User_ID", "Ho_Ten", "Email", "Vai_Tro", "Don_Vi", "Trang_Thai"],
      samples: [
        ["U01", "ĐẶNG HOÀNG NGHĨA", emailHienTai, "Tư vấn giám sát", "DSPCONS", "Đang hoạt động"],
        ["U02", "PHẠM MINH THƯƠNG", "hse.vicons@congty.vn", "Kỹ sư an toàn", "VICONS", "Đang hoạt động"],
        ["U03", "ĐẠI DIỆN CHỦ ĐẦU TƯ", "cdt.pmh@congty.vn", "Chủ đầu tư", "PHÚ MỸ HƯNG", "Đang hoạt động"]
      ]
    },
    "Config": {
      headers: [
        "Config_ID", "Ten_Du_An", "Dia_Diem", "Ten_CDT", "Ten_TVGS", "Ten_NhaThau",
        "Logo_TVGS_URL", "Logo_CDT_URL", "Logo_NT_URL", "Folder_Anh_ID", "Folder_PDF_ID"
      ],
      samples: [
        [
          "CFG01",
          "KHU DÂN CƯ HỖN HỢP CN8-2",
          "LÔ CN8-2 KHU A - ĐÔ THỊ MỚI NAM THÀNH PHỐ, P. TÂN HƯNG, TP HCM",
          "CÔNG TY TNHH PHÁT TRIỂN PHÚ MỸ HƯNG",
          "CÔNG TY TNHH THIẾT KẾ & QUẢN LÝ DSPCONS VIỆT NAM",
          "CÔNG TY TNHH XÂY DỰNG - KỸ THUẬT VIỄN ĐÔNG (VICONS)",
          "", "", "",
          folderAnh.getId(),
          folderPDF.getId()
        ]
      ]
    },
    "NhatKy_VanDe": {
      headers: [
        "Ma_Van_De", "Ngay_Ghi_Nhan", "Tuan_So", "Khu_Vuc", "Vi_Tri", "Hang_Muc",
        "Muc_Do_Rui_Ro", "Don_Vi_Phan_Hoi", "Noi_Dung_Van_De", "Anh_Van_De", "Nguoi_Tao",
        "Noi_Dung_Phan_Hoi", "Anh_Phan_Hoi", "Nguoi_Phan_Hoi", "Thoi_Gian_Phan_Hoi",
        "Trang_Thai", "Nguoi_Dong", "Thoi_Gian_Dong"
      ],
      samples: [
        [
          "VD-001", now, tuanHienTai, "ZONE 1", "Sàn GF trục 9-12/A-F", "Điện thi công tạm",
          "Khẩn cấp", "Thầu phụ Cơ điện (MEP)", "Tủ điện tạm thiếu nắp che mưa và chưa đấu dây tiếp địa an toàn.",
          "", emailHienTai, "", "", "", "", "Mới mở", "", ""
        ]
      ]
    },
    "BaoCao_Ngay": {
      headers: [
        "Report_ID", "Ngay_Bao_Cao", "Tuan_So", "Thoi_Tiet_Sang", "Thoi_Tiet_Chieu", "Nhiet_Do",
        "Tong_Cong_Nhan", "Tong_May_Moc", "Chi_Tiet_Nhan_Luc_JSON", "Chi_Tiet_Thiet_Bi_JSON",
        "Tong_Van_De", "Da_Dong", "Con_Ton", "Muc_Do_An_Toan", "Ghi_Chu_Tong_Hop",
        "Nguoi_Nop", "Trang_Thai", "Nhan_Xet_TVGS", "Nguoi_Duyet", "Thoi_Gian_Duyet", "File_PDF_URL"
      ],
      samples: []
    }
  };

  for (let sheetName in cauTruc) {
    let sheet = ss.getSheetByName(sheetName);
    if (!sheet) {
      sheet = ss.insertSheet(sheetName);
    } else {
      sheet.clear();
    }
    const headers = cauTruc[sheetName].headers;
    const samples = cauTruc[sheetName].samples;

    sheet.getRange(1, 1, 1, headers.length).setValues([headers]);
    sheet.getRange(1, 1, 1, headers.length)
      .setBackground("#1e3a8a")
      .setFontColor("#ffffff")
      .setFontWeight("bold")
      .setHorizontalAlignment("center");
    sheet.setFrozenRows(1);

    if (samples.length > 0) {
      sheet.getRange(2, 1, samples.length, headers.length).setValues(samples);
    }
    sheet.autoResizeColumns(1, headers.length);
  }

  const sheet1 = ss.getSheetByName("Sheet1") || ss.getSheetByName("Trang tính1");
  if (sheet1 && ss.getSheets().length > 1) ss.deleteSheet(sheet1);

  try {
    SpreadsheetApp.getUi().alert("Đã khởi tạo hoàn chỉnh 5 bảng dữ liệu chuẩn CN8-2 và 2 thư mục Drive!");
  } catch (e) {}
}

// ============================================================
// 2. API LẤY DỮ LIỆU CHO GIAO DIỆN & KẾ THỪA NGÀY HÔM TRƯỚC
// ============================================================
function getDashboardData() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const tz = Session.getScriptTimeZone();
  const userEmail = Session.getActiveUser().getEmail() || "tvgs@dspcons.vn";

  const sheetToJson = (name) => {
    const sh = ss.getSheetByName(name);
    if (!sh || sh.getLastRow() < 2) return [];
    const values = sh.getDataRange().getValues();
    const headers = values[0];
    return values.slice(1).filter(r => r[0] !== "").map(row => {
      let obj = {};
      headers.forEach((h, i) => {
        let val = row[i];
        if (val instanceof Date) {
          val = Utilities.formatDate(val, tz, "yyyy-MM-dd HH:mm");
        }
        obj[h] = val;
      });
      return obj;
    });
  };

  const config = sheetToJson("Config")[0] || { Ten_Du_An: "KHU DÂN CƯ HỖN HỢP CN8-2" };
  const users = sheetToJson("Users");
  const danhMuc = sheetToJson("DanhMuc").filter(d => d.Trang_Thai === "Đang dùng");
  const baoCaoNgay = sheetToJson("BaoCao_Ngay").reverse();
  const nhatKyVanDe = sheetToJson("NhatKy_VanDe").reverse();

  const currentUser = users.find(u => String(u.Email).toLowerCase() === userEmail.toLowerCase()) || {
    Ho_Ten: userEmail.split("@")[0].toUpperCase(),
    Email: userEmail,
    Vai_Tro: "Tư vấn giám sát",
    Don_Vi: "DSPCONS"
  };

  // Danh sách Nhân lực & Thiết bị mặc định (hoặc kế thừa từ báo cáo gần nhất)
  const defaultManpower = [
    { role: "Quản lý dự án / Project Manager", count: 1 },
    { role: "Chỉ huy trưởng / Site Manager", count: 1 },
    { role: "QA/QC/QS / Shop drawing / Thư ký", count: 8 },
    { role: "Giám sát thi công / Construction supervisor", count: 6 },
    { role: "An Toàn / Safety", count: 2 },
    { role: "Bảo vệ / Body Guard", count: 4 },
    { role: "Trắc đạc / Surveyor", count: 5 },
    { role: "Công nhật / Workers", count: 24 },
    { role: "Tổ thép / Steel workers", count: 32 },
    { role: "Tổ cốp pha / Coffa workers", count: 25 },
    { role: "Nhân sự MEP văn phòng / MEP offices", count: 15 },
    { role: "Công nhân MEP / MEP workers", count: 10 }
  ];

  const defaultMachinery = [
    { name: "Cẩu tháp / Tower crane", count: 2 },
    { name: "Xe cẩu / Crane", count: 1 },
    { name: "Máy hàn / Welding Machine", count: 6 },
    { name: "Máy bơm nước / Water Pump", count: 2 },
    { name: "Máy cắt, uốn sắt / Rebar cutting bending machine", count: 4 },
    { name: "Máy đầm dùi / Vibrator", count: 2 },
    { name: "Máy đục bê tông / Concrete chipping machine", count: 4 },
    { name: "Máy khoan bê tông / Concrete drill", count: 3 },
    { name: "Máy toàn đạc / Electronic Total Station", count: 1 },
    { name: "Máy laze / Laser machine", count: 4 },
    { name: "Xe bơm bê tông / Concrete pump truck", count: 0 }
  ];

  let inheritedManpower = defaultManpower;
  let inheritedMachinery = defaultMachinery;
  if (baoCaoNgay.length > 0) {
    try {
      if (baoCaoNgay[0].Chi_Tiet_Nhan_Luc_JSON) inheritedManpower = JSON.parse(baoCaoNgay[0].Chi_Tiet_Nhan_Luc_JSON);
      if (baoCaoNgay[0].Chi_Tiet_Thiet_Bi_JSON) inheritedMachinery = JSON.parse(baoCaoNgay[0].Chi_Tiet_Thiet_Bi_JSON);
    } catch (e) {}
  }

  return {
    todayStr: Utilities.formatDate(new Date(), tz, "yyyy-MM-dd"),
    projectName: config.Ten_Du_An || "KHU DÂN CƯ HỖN HỢP CN8-2",
    currentUser: currentUser,
    danhMuc: {
      donViPhanHoi: danhMuc.filter(d => d.Loai_DM === "Đơn vị phản hồi").map(d => d.Gia_Tri),
      khuVuc: danhMuc.filter(d => d.Loai_DM === "Khu vực").map(d => d.Gia_Tri),
      viTri: danhMuc.filter(d => d.Loai_DM === "Vị trí").map(d => d.Gia_Tri),
      hangMuc: danhMuc.filter(d => d.Loai_DM === "Hạng mục").map(d => d.Gia_Tri)
    },
    inheritedManpower: inheritedManpower,
    inheritedMachinery: inheritedMachinery,
    nhatKyVanDe: nhatKyVanDe,
    baoCaoNgay: baoCaoNgay
  };
}

// ============================================================
// 3. BƯỚC 1: HOẠT ĐỘNG TRONG NGÀY (TẠO -> PHẢN HỒI -> ĐÓNG)
// ============================================================
function taoVanDeMoi(payload) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const sh = ss.getSheetByName("NhatKy_VanDe");
  const folderAnhId = layFolderId(ss, "J2", "01_HinhAnh");
  const now = new Date();
  const userEmail = Session.getActiveUser().getEmail() || "user@congty.vn";
  const maVD = "VD-" + Utilities.formatDate(now, Session.getScriptTimeZone(), "yyyyMMdd-HHmmss");

  let urlAnh = "";
  if (payload.anhBase64) {
    urlAnh = uploadBase64ToDrive(payload.anhBase64, maVD + "_Before.jpg", folderAnhId);
  }

  const viTriDayDu = payload.viTriChiTiet
    ? `${payload.viTri} (${payload.viTriChiTiet})`
    : (payload.viTri || "");

  sh.appendRow([
    maVD, now, tinhTuanHienTai(now),
    payload.khuVuc || "ZONE 1",
    viTriDayDu,
    payload.hangMuc || "",
    payload.mucDoRuiRo || "Trung bình",
    payload.donViPhanHoi || "VICONS - Thi công Xây dựng",
    payload.noiDung || "",
    urlAnh,
    userEmail,
    "", "", "", "",
    "Mới mở", "", ""
  ]);

  return { success: true, message: "Đã ghi nhận vấn đề " + maVD };
}

function phanHoiVanDe(maVanDe, noiDungPhanHoi, anhPhanHoiBase64) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const sh = ss.getSheetByName("NhatKy_VanDe");
  const data = sh.getDataRange().getValues();
  const headers = data[0];
  const userEmail = Session.getActiveUser().getEmail() || "hse@congty.vn";
  const folderAnhId = layFolderId(ss, "J2", "01_HinhAnh");

  for (let i = 1; i < data.length; i++) {
    if (String(data[i][headers.indexOf("Ma_Van_De")]) === String(maVanDe)) {
      const r = i + 1;
      let urlAnhPH = data[i][headers.indexOf("Anh_Phan_Hoi")] || "";
      if (anhPhanHoiBase64) {
        urlAnhPH = uploadBase64ToDrive(anhPhanHoiBase64, maVanDe + "_After.jpg", folderAnhId);
      }
      sh.getRange(r, headers.indexOf("Noi_Dung_Phan_Hoi") + 1).setValue(noiDungPhanHoi || "");
      sh.getRange(r, headers.indexOf("Anh_Phan_Hoi") + 1).setValue(urlAnhPH);
      sh.getRange(r, headers.indexOf("Nguoi_Phan_Hoi") + 1).setValue(userEmail);
      sh.getRange(r, headers.indexOf("Thoi_Gian_Phan_Hoi") + 1).setValue(new Date());
      sh.getRange(r, headers.indexOf("Trang_Thai") + 1).setValue("Đã phản hồi");
      return { success: true, message: "Đã gửi phản hồi khắc phục cho " + maVanDe };
    }
  }
  return { success: false, message: "Không tìm thấy mã vấn đề: " + maVanDe };
}

function dongVanDe(maVanDe) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const sh = ss.getSheetByName("NhatKy_VanDe");
  const data = sh.getDataRange().getValues();
  const headers = data[0];
  const userEmail = Session.getActiveUser().getEmail() || "tvgs@dspcons.vn";

  for (let i = 1; i < data.length; i++) {
    if (String(data[i][headers.indexOf("Ma_Van_De")]) === String(maVanDe)) {
      const r = i + 1;
      sh.getRange(r, headers.indexOf("Trang_Thai") + 1).setValue("Đã đóng");
      sh.getRange(r, headers.indexOf("Nguoi_Dong") + 1).setValue(userEmail);
      sh.getRange(r, headers.indexOf("Thoi_Gian_Dong") + 1).setValue(new Date());
      return { success: true, message: "Đã xác nhận ĐÓNG vấn đề " + maVanDe };
    }
  }
  return { success: false, message: "Không tìm thấy mã vấn đề: " + maVanDe };
}

// ============================================================
// 4. BƯỚC 2: HSE NỘP BÁO CÁO (HỖ TRỢ NỘP MỚI & SỬA BÁO CÁO BỊ TRẢ VỀ)
// ============================================================
function luuBaoCaoNgay(payload) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const sh = ss.getSheetByName("BaoCao_Ngay");
  const now = new Date();
  const tz = Session.getScriptTimeZone();
  const userEmail = Session.getActiveUser().getEmail() || "hse@vicons.vn";

  const manpowerList = payload.manpowerList || [];
  const machineryList = payload.machineryList || [];
  const tongCN = manpowerList.reduce((acc, item) => acc + (Number(item.count) || 0), 0);
  const tongMM = machineryList.reduce((acc, item) => acc + (Number(item.count) || 0), 0);

  // Nếu đang chỉnh sửa báo cáo bị TVGS trả về -> Cập nhật đúng dòng cũ
  if (payload.reportId) {
    const data = sh.getDataRange().getValues();
    const headers = data[0];
    for (let i = 1; i < data.length; i++) {
      if (String(data[i][headers.indexOf("Report_ID")]) === String(payload.reportId)) {
        const r = i + 1;
        sh.getRange(r, headers.indexOf("Thoi_Tiet_Sang") + 1).setValue(payload.thoiTietSang || "Nắng nhẹ / Sunny");
        sh.getRange(r, headers.indexOf("Thoi_Tiet_Chieu") + 1).setValue(payload.thoiTietChieu || "Nắng / Sunny");
        sh.getRange(r, headers.indexOf("Nhiet_Do") + 1).setValue(payload.nhietDo || "27°C - 32°C");
        sh.getRange(r, headers.indexOf("Tong_Cong_Nhan") + 1).setValue(tongCN);
        sh.getRange(r, headers.indexOf("Tong_May_Moc") + 1).setValue(tongMM);
        sh.getRange(r, headers.indexOf("Chi_Tiet_Nhan_Luc_JSON") + 1).setValue(JSON.stringify(manpowerList));
        sh.getRange(r, headers.indexOf("Chi_Tiet_Thiet_Bi_JSON") + 1).setValue(JSON.stringify(machineryList));
        sh.getRange(r, headers.indexOf("Tong_Van_De") + 1).setValue(Number(payload.tongVanDe) || 0);
        sh.getRange(r, headers.indexOf("Da_Dong") + 1).setValue(Number(payload.daDong) || 0);
        sh.getRange(r, headers.indexOf("Con_Ton") + 1).setValue(Number(payload.conTon) || 0);
        sh.getRange(r, headers.indexOf("Muc_Do_An_Toan") + 1).setValue(payload.mucDoAnToan || "Bình thường");
        sh.getRange(r, headers.indexOf("Ghi_Chu_Tong_Hop") + 1).setValue(payload.ghiChuTongHop || "");
        sh.getRange(r, headers.indexOf("Nguoi_Nop") + 1).setValue(userEmail);
        sh.getRange(r, headers.indexOf("Trang_Thai") + 1).setValue("Chờ duyệt");
        return { success: true, message: "Đã cập nhật và nộp lại Báo cáo " + payload.reportId + " cho TVGS!" };
      }
    }
  }

  // Nộp báo cáo mới
  const reportId = "BCN-" + Utilities.formatDate(now, tz, "yyyyMMdd-HHmm");
  sh.appendRow([
    reportId,
    now,
    tinhTuanHienTai(now),
    payload.thoiTietSang || "Nắng nhẹ / Sunny",
    payload.thoiTietChieu || "Nắng / Sunny",
    payload.nhietDo || "27°C - 32°C",
    tongCN,
    tongMM,
    JSON.stringify(manpowerList),
    JSON.stringify(machineryList),
    Number(payload.tongVanDe) || 0,
    Number(payload.daDong) || 0,
    Number(payload.conTon) || 0,
    payload.mucDoAnToan || "Bình thường",
    payload.ghiChuTongHop || "",
    userEmail,
    "Chờ duyệt",
    "", "", "", ""
  ]);

  return { success: true, message: "Đã nộp Báo cáo ngày " + reportId + " chờ TVGS duyệt!" };
}

// ============================================================
// 5. BƯỚC 3: TVGS DUYỆT & TỰ ĐỘNG XUẤT PDF CHUẨN MẪU DỰ ÁN
// ============================================================
function duyetVaXuatPDF(reportId, trangThaiMoi, nhanXet) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const sh = ss.getSheetByName("BaoCao_Ngay");
  const data = sh.getDataRange().getValues();
  const headers = data[0];
  const tz = Session.getScriptTimeZone();
  const userEmail = Session.getActiveUser().getEmail() || "tvgs@dspcons.vn";
  const now = new Date();

  // Tìm họ tên người nộp & người duyệt từ bảng Users
  const usersSh = ss.getSheetByName("Users");
  let userMap = {};
  if (usersSh && usersSh.getLastRow() >= 2) {
    usersSh.getDataRange().getValues().slice(1).forEach(u => {
      if (u[2]) userMap[String(u[2]).toLowerCase()] = u[1];
    });
  }

  for (let i = 1; i < data.length; i++) {
    if (String(data[i][headers.indexOf("Report_ID")]) === String(reportId)) {
      const r = i + 1;
      sh.getRange(r, headers.indexOf("Trang_Thai") + 1).setValue(trangThaiMoi);
      sh.getRange(r, headers.indexOf("Nhan_Xet_TVGS") + 1).setValue(nhanXet || "");
      sh.getRange(r, headers.indexOf("Nguoi_Duyet") + 1).setValue(userEmail);
      sh.getRange(r, headers.indexOf("Thoi_Gian_Duyet") + 1).setValue(now);

      let pdfUrl = "";
      if (trangThaiMoi === "Đã duyệt") {
        let rowObj = {};
        headers.forEach((h, idx) => rowObj[h] = data[i][idx]);
        const emailNop = String(rowObj.Nguoi_Nop || "").toLowerCase();
        rowObj.Ten_Nguoi_Nop = userMap[emailNop] || rowObj.Nguoi_Nop;
        rowObj.Ten_Nguoi_Duyet = userMap[userEmail.toLowerCase()] || userEmail;
        rowObj.Thoi_Gian_Duyet_Str = Utilities.formatDate(now, tz, "dd/MM/yyyy HH:mm");
        rowObj.Nhan_Xet_TVGS = nhanXet || "Đồng ý xác nhận";

        pdfUrl = taoFilePDFBaoCaoNgay(ss, rowObj);
        sh.getRange(r, headers.indexOf("File_PDF_URL") + 1).setValue(pdfUrl);
      }

      return {
        success: true,
        pdfUrl: pdfUrl,
        message: trangThaiMoi === "Đã duyệt"
          ? "Đã duyệt và xuất file PDF thành công cho " + reportId
          : "Đã trả lại báo cáo " + reportId + " cho HSE chỉnh sửa."
      };
    }
  }
  return { success: false, message: "Không tìm thấy báo cáo: " + reportId };
}

function taoFilePDFBaoCaoNgay(ss, bc) {
  const tz = Session.getScriptTimeZone();
  const cfgSh = ss.getSheetByName("Config");
  let cfg = {
    Ten_Du_An: "KHU DÂN CƯ HỖN HỢP CN8-2",
    Dia_Diem: "LÔ CN8-2 KHU A - ĐÔ THỊ MỚI NAM THÀNH PHỐ, P. TÂN HƯNG, TP HCM",
    Ten_CDT: "CÔNG TY TNHH PHÁT TRIỂN PHÚ MỸ HƯNG",
    Ten_TVGS: "CÔNG TY TNHH THIẾT KẾ & QUẢN LÝ DSPCONS VIỆT NAM",
    Ten_NhaThau: "CÔNG TY TNHH XÂY DỰNG - KỸ THUẬT VIỄN ĐÔNG (VICONS)",
    Logo_TVGS_URL: "", Logo_CDT_URL: "", Logo_NT_URL: ""
  };
  if (cfgSh && cfgSh.getLastRow() >= 2) {
    const cVals = cfgSh.getDataRange().getValues();
    cVals[0].forEach((h, idx) => { if (cVals[1][idx]) cfg[h] = cVals[1][idx]; });
  }
  const folderPdfId = layFolderId(ss, "K2", "02_BaoCao_PDF");

  const ngayBC_ISO = (bc.Ngay_Bao_Cao instanceof Date)
    ? Utilities.formatDate(bc.Ngay_Bao_Cao, tz, "yyyy-MM-dd")
    : String(bc.Ngay_Bao_Cao).slice(0, 10);
  const ngayBC_VN = (bc.Ngay_Bao_Cao instanceof Date)
    ? Utilities.formatDate(bc.Ngay_Bao_Cao, tz, "dd/MM/yyyy")
    : ngayBC_ISO.split("-").reverse().join("/");

  // Parse Nhân lực & Thiết bị
  let manpower = [];
  let machinery = [];
  try { manpower = JSON.parse(bc.Chi_Tiet_Nhan_Luc_JSON || "[]"); } catch (e) {}
  try { machinery = JSON.parse(bc.Chi_Tiet_Thiet_Bi_JSON || "[]"); } catch (e) {}

  const activeMachineryTypes = machinery.filter(m => Number(m.count) > 0).length;

  // Lấy ảnh Biểu đồ Nhân lực tĩnh qua QuickChart (Base64)
  const chartBase64 = taoBieuDoNhanLucBase64(manpower);

  // Gom các vấn đề trong ngày & tồn đọng từ NhatKy_VanDe
  const vdSh = ss.getSheetByName("NhatKy_VanDe");
  let dsVanDe = [];
  if (vdSh && vdSh.getLastRow() >= 2) {
    const vdVals = vdSh.getDataRange().getValues();
    const vdH = vdVals[0];
    dsVanDe = vdVals.slice(1).filter(row => {
      if (!row[0]) return false;
      const d = (row[1] instanceof Date) ? Utilities.formatDate(row[1], tz, "yyyy-MM-dd") : String(row[1]).slice(0, 10);
      const st = row[vdH.indexOf("Trang_Thai")];
      return d === ngayBC_ISO || st !== "Đã đóng";
    }).map(row => {
      let o = {};
      vdH.forEach((h, idx) => {
        let v = row[idx];
        if (v instanceof Date) v = Utilities.formatDate(v, tz, "dd/MM/yyyy HH:mm");
        o[h] = v;
      });
      return o;
    });
  }

  // Mã QR góc phải (giống mẫu Verified by Consultant)
  const shortCode = String(bc.Report_ID).slice(-8);
  const qrData = encodeURIComponent(`ID:${bc.Report_ID}|DUYET:${bc.Nguoi_Duyet}|NGAY:${ngayBC_VN}`);
  const qrBase64 = fetchUrlToBase64(`https://api.qrserver.com/v1/create-qr-code/?size=120x120&data=${qrData}`);

  // Logo 3 bên (Base64 từ Drive nếu có, hoặc huy hiệu nhận diện chuẩn)
  const logoTvgs = renderLogoBlock(cfg.Logo_TVGS_URL, "DSPCONS", "#ea580c", "TƯ VẤN GIÁM SÁT / CONSULTANT");
  const logoCdt  = renderLogoBlock(cfg.Logo_CDT_URL, "PHÚ MỸ HƯNG", "#b45309", "CHỦ ĐẦU TƯ / CLIENT");
  const logoNt   = renderLogoBlock(cfg.Logo_NT_URL, "VICONS", "#1d4ed8", "NHÀ THẦU THI CÔNG / CONTRACTOR");

  // Render Bảng Nhân lực & Thiết bị 2 cột
  const mpRows = manpower.map((m, idx) => `
    <tr>
      <td style="text-align:center;color:#64748b;">${idx + 1}</td>
      <td>${m.role}</td>
      <td style="text-align:center;font-weight:bold;">${m.count}</td>
    </tr>`).join("");

  const mcRows = machinery.map((m, idx) => {
    const isZero = Number(m.count) === 0;
    const style = isZero ? 'color:#94a3b8;' : '';
    return `
    <tr style="${style}">
      <td style="text-align:center;">${idx + 1}</td>
      <td>${m.name}</td>
      <td style="text-align:center;font-weight:${isZero ? 'normal' : 'bold'};">${m.count}</td>
    </tr>`;
  }).join("");

  // Render Bảng Vấn đề & Cặp Ảnh Before / After nhúng trực tiếp
  const issueRowsHtml = dsVanDe.length > 0 ? dsVanDe.map((v, idx) => `
    <tr>
      <td style="text-align:center;">${idx + 1}</td>
      <td><b>${v.Ma_Van_De}</b><br/><span style="font-size:9px;color:#475569;">${v.Khu_Vuc} - ${v.Vi_Tri}</span></td>
      <td><b>${v.Don_Vi_Phan_Hoi}</b><br/><span style="font-size:9px;color:#64748b;">${v.Hang_Muc}</span></td>
      <td>${v.Noi_Dung_Van_De}</td>
      <td>${v.Noi_Dung_Phan_Hoi || "<i>Đang xử lý / Chưa phản hồi</i>"}</td>
      <td style="text-align:center;font-weight:bold;color:${v.Trang_Thai === 'Đã đóng' ? '#059669' : '#dc2626'};">${v.Trang_Thai}</td>
    </tr>`).join("") : `<tr><td colspan="6" style="text-align:center;color:#64748b;">Không phát sinh vấn đề mất an toàn trong ngày.</td></tr>`;

  const photoPairsHtml = dsVanDe.filter(v => v.Anh_Van_De || v.Anh_Phan_Hoi).map(v => {
    const b64Before = v.Anh_Van_De ? driveUrlToBase64(v.Anh_Van_De) : "";
    const b64After  = v.Anh_Phan_Hoi ? driveUrlToBase64(v.Anh_Phan_Hoi) : "";
    return `
      <div class="photo-pair">
        <div class="photo-pair-title">
          <b>${v.Ma_Van_De}</b> — ${v.Khu_Vuc} (${v.Vi_Tri}) | Đơn vị xử lý: <b>${v.Don_Vi_Phan_Hoi}</b> | Trạng thái: <b>${v.Trang_Thai}</b>
        </div>
        <table class="photo-grid">
          <tr>
            <td width="50%">
              <div class="badge-before">BEFORE — HIỆN TRẠNG GHI NHẬN</div>
              ${b64Before ? `<img src="${b64Before}" class="site-img" />` : `<div class="no-img">Không có ảnh ghi nhận</div>`}
              <div class="img-caption">${v.Noi_Dung_Van_De}<br/><i>Ghi nhận: ${v.Ngay_Ghi_Nhan}</i></div>
            </td>
            <td width="50%">
              <div class="badge-after">AFTER — KẾT QUẢ KHẮC PHỤC</div>
              ${b64After ? `<img src="${b64After}" class="site-img" />` : `<div class="no-img">Chưa có ảnh khắc phục</div>`}
              <div class="img-caption">${v.Noi_Dung_Phan_Hoi || "Đang chờ đơn vị phản hồi"}<br/><i>${v.Thoi_Gian_Phan_Hoi ? "Phản hồi: " + v.Thoi_Gian_Phan_Hoi : ""}</i></div>
            </td>
          </tr>
        </table>
      </div>`;
  }).join("");

  const html = `
  <!DOCTYPE html>
  <html>
  <head>
    <meta charset="UTF-8">
    <style>
      @page { size: A4; margin: 12mm; }
      body { font-family: Arial, Helvetica, sans-serif; font-size: 10.5px; color: #1e293b; margin: 0; padding: 0; }
      .logo-table { width: 100%; border-collapse: collapse; margin-bottom: 8px; }
      .logo-table td { width: 33.33%; text-align: center; vertical-align: middle; border: none; }
      .title-wrap { position: relative; text-align: center; margin-bottom: 10px; padding-right: 95px; padding-left: 95px; }
      .doc-title { font-size: 16px; font-weight: bold; color: #0f172a; margin: 2px 0; }
      .proj-title { font-size: 12.5px; font-weight: bold; color: #1e3a8a; margin: 2px 0; }
      .proj-loc { font-size: 10px; color: #334155; }
      .qr-box { position: absolute; right: 0; top: -6px; text-align: center; }
      .qr-label { font-size: 7.5px; color: #2563eb; font-weight: bold; }
      .qr-code { font-size: 7.5px; color: #475569; font-family: monospace; }
      .party-info { width: 100%; border-collapse: collapse; margin-bottom: 8px; font-size: 10px; }
      .party-info td { padding: 2px 4px; border: none; vertical-align: top; }
      .weather-table { width: 100%; border-collapse: collapse; margin-bottom: 12px; }
      .weather-table td { border: 1px solid #cbd5e1; padding: 6px 8px; width: 25%; background: #ffffff; }
      .w-lbl { font-size: 9px; color: #64748b; }
      .w-val { font-size: 11px; font-weight: bold; color: #0f172a; margin-top: 2px; }

      /* Section Header Bar (Navy + Orange Left Accent giống mẫu) */
      .sec-bar {
        background-color: #17377a;
        color: #ffffff;
        font-weight: bold;
        font-size: 11px;
        padding: 6px 10px;
        border-left: 5px solid #f59e0b;
        margin-top: 12px;
        margin-bottom: 6px;
        display: flex;
        justify-content: space-between;
      }
      .sec-right { color: #fbbf24; font-weight: bold; }

      .two-col { width: 100%; border-collapse: collapse; }
      .two-col > tbody > tr > td { width: 49%; vertical-align: top; border: none; padding: 0; }
      .data-table { width: 100%; border-collapse: collapse; font-size: 10px; }
      .data-table th { background-color: #f8fafc; color: #0f172a; font-weight: bold; border: 1px solid #cbd5e1; padding: 5px 6px; text-align: left; }
      .data-table td { border: 1px solid #cbd5e1; padding: 4px 6px; vertical-align: middle; }
      .total-row td { background-color: #f1f5f9; font-weight: bold; color: #1e3a8a; }

      .hse-box { border: 1px solid #cbd5e1; padding: 8px 10px; background: #ffffff; border-radius: 3px; line-height: 1.45; }
      .chart-wrap { text-align: center; border: 1px solid #e2e8f0; padding: 6px; margin-top: 8px; background: #ffffff; page-break-inside: avoid; }

      .photo-pair { border: 1px solid #cbd5e1; margin-bottom: 10px; page-break-inside: avoid; background: #ffffff; }
      .photo-pair-title { background: #f1f5f9; padding: 5px 8px; font-size: 10px; border-bottom: 1px solid #cbd5e1; color: #0f172a; }
      .photo-grid { width: 100%; border-collapse: collapse; }
      .photo-grid td { border: 1px solid #e2e8f0; padding: 6px; vertical-align: top; text-align: center; }
      .badge-before { background: #fef2f2; color: #b91c1c; font-weight: bold; font-size: 9px; padding: 3px; border: 1px solid #fecaca; margin-bottom: 5px; }
      .badge-after { background: #ecfdf5; color: #047857; font-weight: bold; font-size: 9px; padding: 3px; border: 1px solid #a7f3d0; margin-bottom: 5px; }
      .site-img { width: 100%; max-height: 195px; object-fit: cover; border: 1px solid #cbd5e1; }
      .no-img { height: 120px; line-height: 120px; background: #f8fafc; color: #94a3b8; font-style: italic; border: 1px dashed #cbd5e1; }
      .img-caption { font-size: 9.5px; color: #334155; text-align: left; margin-top: 4px; line-height: 1.35; }

      .sign-table { width: 100%; border-collapse: collapse; margin-top: 22px; page-break-inside: avoid; }
      .sign-table td { width: 50%; text-align: center; vertical-align: top; border: none; }
      .sign-title { font-weight: bold; font-size: 10.5px; color: #0f172a; }
      .sign-sub { font-size: 10px; color: #334155; margin-top: 2px; }
      .sign-name { font-weight: bold; font-size: 11px; color: #0f172a; margin-top: 45px; text-transform: uppercase; }
    </style>
  </head>
  <body>
    <!-- 3 LOGOS HEADER -->
    <table class="logo-table">
      <tr>
        <td>${logoTvgs}</td>
        <td>${logoCdt}</td>
        <td>${logoNt}</td>
      </tr>
    </table>

    <!-- TITLE & QR -->
    <div class="title-wrap">
      <div class="doc-title">BÁO CÁO NGÀY / DAILY REPORT</div>
      <div class="proj-title">CÔNG TRÌNH / PROJECT: ${cfg.Ten_Du_An}</div>
      <div class="proj-loc"><b>ĐỊA ĐIỂM / LOCATION:</b> ${cfg.Dia_Diem}</div>
      ${qrBase64 ? `
      <div class="qr-box">
        <div class="qr-label">Verified by Consultant</div>
        <img src="${qrBase64}" width="64" height="64" />
        <div class="qr-code">${shortCode}</div>
      </div>` : ""}
    </div>

    <!-- PARTY INFO -->
    <table class="party-info">
      <tr>
        <td width="50%"><b>CHỦ ĐẦU TƯ / CLIENT:</b> ${cfg.Ten_CDT}</td>
        <td width="50%"><b>TƯ VẤN GIÁM SÁT / CONSULTANT:</b> ${cfg.Ten_TVGS}</td>
      </tr>
      <tr>
        <td colspan="2"><b>NHÀ THẦU THI CÔNG / CONTRACTOR:</b> ${cfg.Ten_NhaThau}</td>
      </tr>
    </table>

    <!-- WEATHER BAR -->
    <table class="weather-table">
      <tr>
        <td><div class="w-lbl">Ngày / Date:</div><div class="w-val">${ngayBC_VN}</div></td>
        <td><div class="w-lbl">Sáng / Morning Weather:</div><div class="w-val">${bc.Thoi_Tiet_Sang}</div></td>
        <td><div class="w-lbl">Chiều / Afternoon Weather:</div><div class="w-val">${bc.Thoi_Tiet_Chieu}</div></td>
        <td><div class="w-lbl">Nhiệt độ / Temp:</div><div class="w-val">${bc.Nhiet_Do}</div></td>
      </tr>
    </table>

    <!-- 1. NHÂN LỰC & THIẾT BỊ -->
    <table class="two-col">
      <tr>
        <td>
          <div class="sec-bar" style="margin-top:0;">
            <span>1. NHÂN LỰC / MANPOWER</span>
            <span class="sec-right">TỔNG: ${bc.Tong_Cong_Nhan} NGƯỜI</span>
          </div>
          <table class="data-table">
            <thead>
              <tr>
                <th width="12%" style="text-align:center;">Stt</th>
                <th width="68%">Chức vụ / Title</th>
                <th width="20%" style="text-align:center;">Số lượng</th>
              </tr>
            </thead>
            <tbody>
              ${mpRows}
              <tr class="total-row">
                <td colspan="2" style="text-align:right;">TỔNG CỘNG / TOTAL:</td>
                <td style="text-align:center;">${bc.Tong_Cong_Nhan}</td>
              </tr>
            </tbody>
          </table>
        </td>
        <td style="width:2%;"></td>
        <td>
          <div class="sec-bar" style="margin-top:0;">
            <span>2. THIẾT BỊ / MACHINERY</span>
            <span class="sec-right">TỔNG LOẠI: ${activeMachineryTypes}</span>
          </div>
          <table class="data-table">
            <thead>
              <tr>
                <th width="12%" style="text-align:center;">Stt</th>
                <th width="68%">Trang thiết bị / Machinery</th>
                <th width="20%" style="text-align:center;">Số lượng</th>
              </tr>
            </thead>
            <tbody>
              ${mcRows}
              <tr class="total-row">
                <td colspan="2" style="text-align:right;">TỔNG THIẾT BỊ / TOTAL:</td>
                <td style="text-align:center;">${bc.Tong_May_Moc}</td>
              </tr>
            </tbody>
          </table>
        </td>
      </tr>
    </table>

    <!-- BIỂU ĐỒ NHÂN LỰC -->
    ${chartBase64 ? `
    <div class="chart-wrap">
      <div style="font-size:9.5px;font-weight:bold;color:#1e3a8a;margin-bottom:4px;">BIỂU ĐỒ PHÂN BỔ NHÂN LỰC CÔNG TRƯỜNG / MANPOWER DISTRIBUTION CHART</div>
      <img src="${chartBase64}" style="max-width:100%;height:175px;" />
    </div>` : ""}

    <!-- 3. SỨC KHỎE VÀ AN TOÀN -->
    <div class="sec-bar">
      <span>3. SỨC KHỎE VÀ AN TOÀN / HEALTH AND SAFETY</span>
      <span class="sec-right">ĐÁNH GIÁ: ${String(bc.Muc_Do_An_Toan).toUpperCase()}</span>
    </div>
    <div class="hse-box">
      <div><b>Tình hình chung:</b> ${bc.Ghi_Chu_Tong_Hop || "Tình hình An toàn lao động tại công trường đảm bảo / On-site occupational safety conditions are fully maintained and guaranteed."}</div>
      <div style="margin-top:4px;font-size:10px;color:#334155;">
        <b>Thống kê vấn đề an toàn:</b> Tổng ghi nhận: <b>${bc.Tong_Van_De}</b> &nbsp;|&nbsp; Đã khắc phục & đóng: <b style="color:#059669;">${bc.Da_Dong}</b> &nbsp;|&nbsp; Còn tồn chuyển tiếp: <b style="color:#dc2626;">${bc.Con_Ton}</b>
      </div>
      <div style="margin-top:4px;font-size:10px;color:#1e3a8a;">
        <b>Ý kiến xác nhận của TVGS:</b> ${bc.Nhan_Xet_TVGS}
      </div>
    </div>

    <table class="data-table" style="margin-top:6px;">
      <thead>
        <tr>
          <th width="5%" style="text-align:center;">Stt</th>
          <th width="18%">Mã & Vị trí</th>
          <th width="18%">Đơn vị phản hồi</th>
          <th width="25%">Nội dung vấn đề (Before)</th>
          <th width="23%">Giải trình khắc phục (After)</th>
          <th width="11%" style="text-align:center;">Trạng thái</th>
        </tr>
      </thead>
      <tbody>${issueRowsHtml}</tbody>
    </table>

    <!-- 4. HÌNH ẢNH THỰC TẾ BEFORE / AFTER -->
    ${photoPairsHtml ? `
    <div class="sec-bar">
      <span>4. HÌNH ẢNH GHI NHẬN & KHẮC PHỤC / BEFORE & AFTER PICTURES</span>
      <span class="sec-right">MINH CHỨNG HIỆN TRƯỜNG</span>
    </div>
    ${photoPairsHtml}` : ""}

    <!-- CHỮ KÝ 2 BÊN -->
    <table class="sign-table">
      <tr>
        <td>
          <div class="sign-title">VICONS CONTRACTOR'S REPRESENTATION</div>
          <div class="sign-sub">ĐẠI DIỆN NHÀ THẦU VICONS</div>
          <div class="sign-name">${bc.Ten_Nguoi_Nop}</div>
        </td>
        <td>
          <div class="sign-title">DSPCONS SUPERVISOR</div>
          <div class="sign-sub">GIÁM SÁT DSPCONS (${bc.Thoi_Gian_Duyet_Str})</div>
          <div class="sign-name">${bc.Ten_Nguoi_Duyet}</div>
        </td>
      </tr>
    </table>
  </body>
  </html>`;

  const blob = Utilities.newBlob(html, MimeType.HTML, `${bc.Report_ID}.html`).getAs(MimeType.PDF);
  blob.setName(`${bc.Report_ID}_BaoCaoNgay_${ngayBC_ISO}.pdf`);
  const folder = DriveApp.getFolderById(folderPdfId);
  const pdfFile = folder.createFile(blob);
  try {
    pdfFile.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
  } catch (e) {}
  return pdfFile.getUrl();
}

// ============================================================
// 6. HÀM HỖ TRỢ DRIVE, BIỂU ĐỒ & BASE64
// ============================================================
function renderLogoBlock(logoUrl, brandText, colorHex, subText) {
  if (logoUrl) {
    const b64 = String(logoUrl).includes("drive.google.com") ? driveUrlToBase64(logoUrl) : fetchUrlToBase64(logoUrl);
    if (b64) {
      return `<img src="${b64}" style="max-height:36px;max-width:140px;" /><div style="font-size:8.5px;font-weight:bold;color:#334155;margin-top:3px;">${subText}</div>`;
    }
  }
  return `<div style="font-size:15px;font-weight:900;color:${colorHex};letter-spacing:0.5px;">${brandText}</div><div style="font-size:8.5px;font-weight:bold;color:#334155;margin-top:2px;">${subText}</div>`;
}

function taoBieuDoNhanLucBase64(manpowerList) {
  const active = (manpowerList || []).filter(m => Number(m.count) > 0);
  if (active.length === 0) return "";
  const labels = active.map(m => String(m.role).split("/")[0].trim());
  const data = active.map(m => Number(m.count) || 0);

  const chartConfig = {
    type: 'bar',
    data: {
      labels: labels,
      datasets: [{
        label: 'Số lượng nhân sự',
        data: data,
        backgroundColor: '#1d4ed8'
      }]
    },
    options: {
      plugins: { legend: { display: false } },
      scales: {
        x: { ticks: { font: { size: 9 } } },
        y: { beginAtZero: true, ticks: { font: { size: 9 } } }
      }
    }
  };
  const url = "https://quickchart.io/chart?width=680&height=210&c=" + encodeURIComponent(JSON.stringify(chartConfig));
  return fetchUrlToBase64(url);
}

function driveUrlToBase64(url) {
  try {
    const match = String(url).match(/[-\w]{25,}/);
    if (!match) return "";
    const file = DriveApp.getFileById(match[0]);
    const blob = file.getBlob();
    return `data:${blob.getContentType()};base64,${Utilities.base64Encode(blob.getBytes())}`;
  } catch (e) {
    return "";
  }
}

function fetchUrlToBase64(url) {
  try {
    const res = UrlFetchApp.fetch(url, { muteHttpExceptions: true });
    if (res.getResponseCode() !== 200) return "";
    const blob = res.getBlob();
    return `data:${blob.getContentType()};base64,${Utilities.base64Encode(blob.getBytes())}`;
  } catch (e) {
    return "";
  }
}

function layHoacTaoThuMuc(parentFolder, tenThuMuc) {
  const folders = parentFolder.getFoldersByName(tenThuMuc);
  return folders.hasNext() ? folders.next() : parentFolder.createFolder(tenThuMuc);
}

function layFolderId(ss, cellRef, fallbackName) {
  const cfg = ss.getSheetByName("Config");
  if (cfg && cfg.getLastRow() >= 2) {
    const id = cfg.getRange(cellRef).getValue();
    if (id) return String(id);
  }
  const ssFile = DriveApp.getFileById(ss.getId());
  const parent = ssFile.getParents().hasNext() ? ssFile.getParents().next() : DriveApp.getRootFolder();
  return layHoacTaoThuMuc(parent, fallbackName).getId();
}

function uploadBase64ToDrive(dataUrl, fileName, folderId) {
  const parts = dataUrl.split(",");
  const contentType = parts[0].match(/:(.*?);/)[1];
  const bytes = Utilities.base64Decode(parts[1]);
  const blob = Utilities.newBlob(bytes, contentType, fileName);
  const file = DriveApp.getFolderById(folderId).createFile(blob);
  try {
    file.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
  } catch (e) {}
  return file.getUrl();
}

function tinhTuanHienTai(date) {
  const tz = Session.getScriptTimeZone();
  return Utilities.formatDate(date, tz, "yyyy") + "-W" + Utilities.formatDate(date, tz, "ww");
}