import { formatRupiah, formatDateId, BOOKING_STATUS_META } from "./format";

export interface ExportBookingItem {
  bookingCode: string;
  customerName: string;
  customerPhone: string;
  customerKtpNumber: string;
  customerAddress: string;
  guaranteeMotorBrand: string;
  guaranteeMotorYear: number;
  guaranteeMotorPlate: string;
  startDate: string;
  endDate: string;
  pickupTime?: string;
  returnTime?: string;
  totalDays: number;
  withDriver: boolean;
  totalPrice: number;
  status: string;
  createdAt: string;
  car: {
    name: string;
  };
}

// ============================================================================
// 1. REAL .XLSX GENERATOR (Zero external dependencies, opens cleanly in Excel)
// ============================================================================

const CRC_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) {
      c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
    table[n] = c >>> 0;
  }
  return table;
})();

function crc32(bytes: Uint8Array): number {
  let c = 0xffffffff;
  for (let i = 0; i < bytes.length; i++) {
    c = CRC_TABLE[(c ^ bytes[i]) & 0xff] ^ (c >>> 8);
  }
  return (c ^ 0xffffffff) >>> 0;
}

function buildZip(files: { name: string; content: string }[]): Blob {
  const encoder = new TextEncoder();
  const entries = files.map((f) => {
    const nameBytes = encoder.encode(f.name);
    const dataBytes = encoder.encode(f.content);
    const crc = crc32(dataBytes);
    return { nameBytes, dataBytes, crc };
  });

  const localParts: Uint8Array[] = [];
  const centralParts: Uint8Array[] = [];
  let offset = 0;

  for (const entry of entries) {
    const localHeader = new Uint8Array(30 + entry.nameBytes.length);
    const lv = new DataView(localHeader.buffer);
    lv.setUint32(0, 0x04034b50, true);
    lv.setUint16(4, 20, true);
    lv.setUint16(6, 0, true);
    lv.setUint16(8, 0, true); // STORE (uncompressed)
    lv.setUint16(10, 0, true);
    lv.setUint16(12, 0, true);
    lv.setUint32(14, entry.crc, true);
    lv.setUint32(18, entry.dataBytes.length, true);
    lv.setUint32(22, entry.dataBytes.length, true);
    lv.setUint16(26, entry.nameBytes.length, true);
    lv.setUint16(28, 0, true);
    localHeader.set(entry.nameBytes, 30);

    localParts.push(localHeader, entry.dataBytes);

    const centralHeader = new Uint8Array(46 + entry.nameBytes.length);
    const cv = new DataView(centralHeader.buffer);
    cv.setUint32(0, 0x02014b50, true);
    cv.setUint16(4, 20, true);
    cv.setUint16(6, 20, true);
    cv.setUint16(8, 0, true);
    cv.setUint16(10, 0, true);
    cv.setUint16(12, 0, true);
    cv.setUint16(14, 0, true);
    cv.setUint32(16, entry.crc, true);
    cv.setUint32(20, entry.dataBytes.length, true);
    cv.setUint32(24, entry.dataBytes.length, true);
    cv.setUint16(28, entry.nameBytes.length, true);
    cv.setUint16(30, 0, true);
    cv.setUint16(32, 0, true);
    cv.setUint16(34, 0, true);
    cv.setUint16(36, 0, true);
    cv.setUint32(38, 0, true);
    cv.setUint32(42, offset, true);
    centralHeader.set(entry.nameBytes, 46);

    centralParts.push(centralHeader);
    offset += localHeader.length + entry.dataBytes.length;
  }

  const centralSize = centralParts.reduce((acc, p) => acc + p.length, 0);
  const eocd = new Uint8Array(22);
  const ev = new DataView(eocd.buffer);
  ev.setUint32(0, 0x06054b50, true);
  ev.setUint16(4, 0, true);
  ev.setUint16(6, 0, true);
  ev.setUint16(8, entries.length, true);
  ev.setUint16(10, entries.length, true);
  ev.setUint32(12, centralSize, true);
  ev.setUint32(16, offset, true);
  ev.setUint16(20, 0, true);

  return new Blob([...localParts, ...centralParts, eocd] as unknown as BlobPart[], {
    type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  });
}

function escapeXml(str: string): string {
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

function colLetter(colIdx: number): string {
  let s = "";
  let n = colIdx + 1;
  while (n > 0) {
    const r = (n - 1) % 26;
    s = String.fromCharCode(65 + r) + s;
    n = Math.floor((n - 1) / 26);
  }
  return s;
}

export function downloadMonthlyExcel(
  bookings: ExportBookingItem[],
  periodLabel: string,
  filterNote?: string
) {
  const validRevenue = bookings
    .filter((b) => ["CONFIRMED", "ONGOING", "COMPLETED"].includes(b.status))
    .reduce((sum, b) => sum + b.totalPrice, 0);

  const subtitleParts = [
    `Periode: ${periodLabel}`,
    filterNote ? `Filter: ${filterNote}` : null,
    `Total Transaksi: ${bookings.length}`,
    `Total Pendapatan: ${formatRupiah(validRevenue)}`,
  ].filter(Boolean);

  const rows: {
    values: (string | number)[];
    style?: number;
    currencyCol?: number;
  }[] = [
    { values: [`REKAPITULASI PENYEWAAN MOBIL - M4H4 TRANS`], style: 1 },
    { values: [subtitleParts.join(" | ")], style: 2 },
    { values: [] },
    {
      values: [
        "No",
        "Kode Booking",
        "Tgl Pemesanan",
        "Nama Penyewa",
        "No. WhatsApp",
        "NIK KTP",
        "Unit Mobil",
        "Layanan",
        "Tgl Mulai",
        "Tgl Selesai",
        "Durasi (Hari)",
        "Motor Jaminan",
        "Plat Motor",
        "Status",
        "Total (Rp)",
      ],
      style: 3,
    },
  ];

  bookings.forEach((b, idx) => {
    const statusLabel = BOOKING_STATUS_META[b.status]?.label || b.status;
    rows.push({
      values: [
        idx + 1,
        b.bookingCode,
        formatDateId(b.createdAt),
        b.customerName,
        b.customerPhone,
        b.customerKtpNumber,
        b.car.name,
        b.withDriver ? "Dengan Sopir" : "Lepas Kunci",
        `${formatDateId(b.startDate)} (${b.pickupTime || "09:00"} WIB)`,
        `${formatDateId(b.endDate)} (${b.returnTime || "09:00"} WIB)`,
        b.totalDays,
        `${b.guaranteeMotorBrand} (${b.guaranteeMotorYear})`,
        b.guaranteeMotorPlate,
        statusLabel,
        b.totalPrice,
      ],
      style: 0,
      currencyCol: 14,
    });
  });

  rows.push({ values: [] });
  rows.push({
    values: [
      "",
      "",
      "",
      "",
      "",
      "",
      "",
      "",
      "",
      "",
      "",
      "",
      "",
      "TOTAL PENDAPATAN (AKTIF/SELESAI):",
      validRevenue,
    ],
    style: 3,
    currencyCol: 14,
  });

  const sheetRowsXml = rows
    .map((r, rIdx) => {
      const rowNum = rIdx + 1;
      const cellsXml = r.values
        .map((val, cIdx) => {
          const ref = `${colLetter(cIdx)}${rowNum}`;
          let st = r.style ?? 0;
          if (r.currencyCol === cIdx && typeof val === "number") {
            st = st === 3 ? 5 : 4;
          }
          if (typeof val === "number") {
            return `<c r="${ref}" s="${st}"><v>${val}</v></c>`;
          }
          return `<c r="${ref}" s="${st}" t="inlineStr"><is><t>${escapeXml(
            String(val ?? "")
          )}</t></is></c>`;
        })
        .join("");
      return `<row r="${rowNum}">${cellsXml}</row>`;
    })
    .join("");

  const sheetXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">
  <cols>
    <col min="1" max="1" width="6" customWidth="1"/>
    <col min="2" max="2" width="18" customWidth="1"/>
    <col min="3" max="3" width="18" customWidth="1"/>
    <col min="4" max="4" width="22" customWidth="1"/>
    <col min="5" max="5" width="16" customWidth="1"/>
    <col min="6" max="6" width="20" customWidth="1"/>
    <col min="7" max="7" width="24" customWidth="1"/>
    <col min="8" max="8" width="15" customWidth="1"/>
    <col min="9" max="10" width="18" customWidth="1"/>
    <col min="11" max="11" width="14" customWidth="1"/>
    <col min="12" max="12" width="22" customWidth="1"/>
    <col min="13" max="13" width="14" customWidth="1"/>
    <col min="14" max="14" width="22" customWidth="1"/>
    <col min="15" max="15" width="18" customWidth="1"/>
  </cols>
  <sheetData>${sheetRowsXml}</sheetData>
</worksheet>`;

  const stylesXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">
  <fonts count="3">
    <font><sz val="11"/><name val="Calibri"/></font>
    <font><b/><sz val="14"/><name val="Calibri"/></font>
    <font><b/><sz val="11"/><name val="Calibri"/></font>
  </fonts>
  <fills count="3">
    <fill><patternFill patternType="none"/></fill>
    <fill><patternFill patternType="gray125"/></fill>
    <fill><patternFill patternType="solid"><fgColor rgb="FFFDE68A"/></patternFill></fill>
  </fills>
  <borders count="2">
    <border><left/><right/><top/><bottom/><diagonal/></border>
    <border>
      <left style="thin"><color auto="1"/></left>
      <right style="thin"><color auto="1"/></right>
      <top style="thin"><color auto="1"/></top>
      <bottom style="thin"><color auto="1"/></bottom>
      <diagonal/>
    </border>
  </borders>
  <cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>
  <cellXfs count="6">
    <xf numFmtId="0" fontId="0" fillId="0" borderId="1" applyBorder="1"/>
    <xf numFmtId="0" fontId="1" fillId="0" borderId="0" applyFont="1"/>
    <xf numFmtId="0" fontId="2" fillId="0" borderId="0" applyFont="1"/>
    <xf numFmtId="0" fontId="2" fillId="2" borderId="1" applyFont="1" applyFill="1" applyBorder="1"/>
    <xf numFmtId="3" fontId="0" fillId="0" borderId="1" applyNumberFormat="1" applyBorder="1"/>
    <xf numFmtId="3" fontId="2" fillId="2" borderId="1" applyNumberFormat="1" applyFont="1" applyFill="1" applyBorder="1"/>
  </cellXfs>
</styleSheet>`;

  const workbookXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">
  <sheets>
    <sheet name="Rekap M4H4 Trans" sheetId="1" r:id="rId1"/>
  </sheets>
</workbook>`;

  const workbookRelsXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/>
  <Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>
</Relationships>`;

  const rootRelsXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/>
</Relationships>`;

  const contentTypesXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
  <Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
  <Default Extension="xml" ContentType="application/xml"/>
  <Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>
  <Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>
  <Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>
</Types>`;

  const blob = buildZip([
    { name: "[Content_Types].xml", content: contentTypesXml },
    { name: "_rels/.rels", content: rootRelsXml },
    { name: "xl/workbook.xml", content: workbookXml },
    { name: "xl/_rels/workbook.xml.rels", content: workbookRelsXml },
    { name: "xl/styles.xml", content: stylesXml },
    { name: "xl/worksheets/sheet1.xml", content: sheetXml },
  ]);

  const slugPeriod = periodLabel.toLowerCase().replace(/[^a-z0-9]+/g, "-");
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `rekap-m4h4-trans-${slugPeriod}.xlsx`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

// ============================================================================
// 2. REAL .PDF GENERATOR (Direct Landscape A4 PDF file download, zero deps)
// ============================================================================

function escapePdfText(str: string): string {
  return str
    .replace(/[^\x20-\x7E]/g, " ")
    .replace(/\\/g, "\\\\")
    .replace(/\(/g, "\\(")
    .replace(/\)/g, "\\)");
}

function truncateText(str: string, maxLen: number): string {
  if (str.length <= maxLen) return str;
  return str.slice(0, maxLen - 2) + "..";
}

export function downloadMonthlyPdf(
  bookings: ExportBookingItem[],
  periodLabel: string,
  filterNote?: string
) {
  // Landscape A4: 842 x 595 pt
  const pageW = 842;
  const pageH = 595;
  const rowsPerPage = 16;

  const validRevenue = bookings
    .filter((b) => ["CONFIRMED", "ONGOING", "COMPLETED"].includes(b.status))
    .reduce((sum, b) => sum + b.totalPrice, 0);

  const activeCount = bookings.filter((b) =>
    ["CONFIRMED", "ONGOING", "COMPLETED"].includes(b.status)
  ).length;

  const chunks: ExportBookingItem[][] = [];
  if (bookings.length === 0) {
    chunks.push([]);
  } else {
    for (let i = 0; i < bookings.length; i += rowsPerPage) {
      chunks.push(bookings.slice(i, i + rowsPerPage));
    }
  }

  const cols = [
    { header: "No", x: 34, w: 26 },
    { header: "Kode Booking", x: 60, w: 92 },
    { header: "Nama Penyewa", x: 152, w: 110 },
    { header: "No. WA", x: 262, w: 78 },
    { header: "Unit Mobil", x: 340, w: 115 },
    { header: "Jadwal Sewa", x: 455, w: 125 },
    { header: "Hr", x: 580, w: 25 },
    { header: "Motor Jaminan", x: 605, w: 95 },
    { header: "Status", x: 700, w: 52 },
    { header: "Total", x: 752, w: 58 },
  ];

  const pageStreams: string[] = chunks.map((pageRows, pageIdx) => {
    const cmds: string[] = [];

    // Header Banner (Dark Charcoal with Gold Accent Bar)
    cmds.push("0.07 0.07 0.09 rg");
    cmds.push(`30 ${pageH - 75} ${pageW - 60} 48 re f`);
    cmds.push("0.83 0.68 0.21 rg");
    cmds.push(`30 ${pageH - 78} ${pageW - 60} 3 re f`);

    // Header Title
    cmds.push("1 1 1 rg");
    cmds.push(
      `BT /F2 15 Tf 42 ${pageH - 50} Td (M4H4 TRANS CAR RENTAL - REKAPITULASI BULANAN) Tj ET`
    );
    cmds.push("0.95 0.82 0.45 rg");
    cmds.push(
      `BT /F1 10 Tf 42 ${pageH - 65} Td (Periode: ${escapePdfText(
        periodLabel
      )}${
        filterNote ? `   |   Filter: ${escapePdfText(truncateText(filterNote, 45))}` : ""
      }   |   Halaman ${pageIdx + 1} dari ${chunks.length}) Tj ET`
    );

    // Summary Strip
    cmds.push("0.96 0.97 0.98 rg");
    cmds.push(`30 ${pageH - 115} ${pageW - 60} 28 re f`);
    cmds.push("0.85 0.87 0.90 RG 0.8 w");
    cmds.push(`30 ${pageH - 115} ${pageW - 60} 28 re S`);

    cmds.push("0.1 0.1 0.12 rg");
    cmds.push(
      `BT /F2 10 Tf 42 ${pageH - 104} Td (Total Pesanan: ${
        bookings.length
      }   |   Pesanan Aktif / Selesai: ${activeCount}   |   Total Pendapatan: ${escapePdfText(
        formatRupiah(validRevenue)
      )}) Tj ET`
    );

    // Table Header
    const tableTop = pageH - 145;
    const rowH = 22;
    cmds.push("0.15 0.15 0.18 rg");
    cmds.push(`30 ${tableTop} ${pageW - 60} ${rowH} re f`);

    cmds.push("1 1 1 rg");
    for (const col of cols) {
      cmds.push(
        `BT /F2 8.5 Tf ${col.x} ${tableTop + 7} Td (${escapePdfText(
          col.header
        )}) Tj ET`
      );
    }

    // Table Rows
    let currentY = tableTop - rowH;
    if (pageRows.length === 0) {
      cmds.push("0.98 0.98 0.99 rg");
      cmds.push(`30 ${currentY} ${pageW - 60} ${rowH} re f`);
      cmds.push("0.4 0.4 0.45 rg");
      cmds.push(
        `BT /F1 9 Tf 42 ${
          currentY + 7
        } Td (Tidak ada data pesanan pada periode ini.) Tj ET`
      );
      currentY -= rowH;
    } else {
      pageRows.forEach((b, idx) => {
        const globalNo = pageIdx * rowsPerPage + idx + 1;
        if (idx % 2 === 1) {
          cmds.push("0.97 0.97 0.98 rg");
          cmds.push(`30 ${currentY} ${pageW - 60} ${rowH} re f`);
        }
        cmds.push("0.88 0.89 0.92 RG 0.5 w");
        cmds.push(`30 ${currentY} ${pageW - 60} ${rowH} re S`);

        const shortStart = b.startDate.slice(0, 10);
        const shortEnd = b.endDate.slice(0, 10);
        const statusShort =
          b.status === "PENDING"
            ? "Pending"
            : b.status === "CONFIRMED"
            ? "Konfirm"
            : b.status === "ONGOING"
            ? "Disewa"
            : b.status === "COMPLETED"
            ? "Selesai"
            : "Batal";

        const cells = [
          String(globalNo),
          truncateText(b.bookingCode, 16),
          truncateText(b.customerName, 18),
          truncateText(b.customerPhone, 14),
          truncateText(
            b.car.name.replace(/^(Toyota|Daihatsu|Honda|Mitsubishi|Suzuki)\s+/i, ""),
            18
          ),
          `${shortStart} s/d ${shortEnd}`,
          String(b.totalDays),
          truncateText(`${b.guaranteeMotorBrand} (${b.guaranteeMotorYear})`, 16),
          statusShort,
          formatRupiah(b.totalPrice).replace(/\s+/g, ""),
        ];

        cmds.push("0.12 0.12 0.15 rg");
        cells.forEach((val, cIdx) => {
          const col = cols[cIdx];
          cmds.push(
            `BT /F1 8 Tf ${col.x} ${currentY + 7} Td (${escapePdfText(
              val
            )}) Tj ET`
          );
        });

        currentY -= rowH;
      });
    }

    // Grand Total Footer on last page
    if (pageIdx === chunks.length - 1) {
      cmds.push("0.99 0.95 0.82 rg");
      cmds.push(`30 ${currentY} ${pageW - 60} ${rowH + 2} re f`);
      cmds.push("0.83 0.68 0.21 RG 1 w");
      cmds.push(`30 ${currentY} ${pageW - 60} ${rowH + 2} re S`);
      cmds.push("0.1 0.1 0.12 rg");
      cmds.push(
        `BT /F2 9.5 Tf 520 ${
          currentY + 7
        } Td (TOTAL PENDAPATAN:   ${escapePdfText(
          formatRupiah(validRevenue)
        )}) Tj ET`
      );
    }

    // Footer Timestamp
    cmds.push("0.5 0.5 0.55 rg");
    cmds.push(
      `BT /F1 8 Tf 30 20 Td (Dicetak otomatis dari Dashboard Admin M4H4 Trans pada ${escapePdfText(
        formatDateId(new Date())
      )}) Tj ET`
    );

    return cmds.join("\n");
  });

  // Assemble PDF Objects
  const objects: string[] = [];
  // Obj 1: Catalog
  objects.push("1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj");
  // Obj 2: Pages placeholder
  const firstPageObjId = 5;
  const pageKids = pageStreams
    .map((_, i) => `${firstPageObjId + i * 2} 0 R`)
    .join(" ");
  objects.push(
    `2 0 obj\n<< /Type /Pages /Kids [ ${pageKids} ] /Count ${pageStreams.length} >>\nendobj`
  );
  // Obj 3: Font Helvetica
  objects.push(
    "3 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>\nendobj"
  );
  // Obj 4: Font Helvetica-Bold
  objects.push(
    "4 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>\nendobj"
  );

  pageStreams.forEach((stream, i) => {
    const pageObjId = firstPageObjId + i * 2;
    const contentObjId = pageObjId + 1;
    objects.push(
      `${pageObjId} 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${pageW} ${pageH}] /Resources << /Font << /F1 3 0 R /F2 4 0 R >> >> /Contents ${contentObjId} 0 R >>\nendobj`
    );
    objects.push(
      `${contentObjId} 0 obj\n<< /Length ${stream.length} >>\nstream\n${stream}\nendstream\nendobj`
    );
  });

  let pdf = "%PDF-1.4\n";
  const offsets: number[] = [0];
  for (const obj of objects) {
    offsets.push(pdf.length);
    pdf += obj + "\n";
  }

  const xrefStart = pdf.length;
  pdf += `xref\n0 ${objects.length + 1}\n`;
  pdf += "0000000000 65535 f \n";
  for (let i = 1; i < offsets.length; i++) {
    pdf += `${String(offsets[i]).padStart(10, "0")} 00000 n \n`;
  }

  pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefStart}\n%%EOF`;

  const blob = new Blob([pdf], { type: "application/pdf" });
  const slugPeriod = periodLabel.toLowerCase().replace(/[^a-z0-9]+/g, "-");
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `rekap-m4h4-trans-${slugPeriod}.pdf`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
