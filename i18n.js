// สลับภาษาไทย / อังกฤษ: แปลข้อความบนหน้าจอหลังวาด (เอกสารที่ออกให้คู่ค้าคงเป็นภาษาไทย)
const LANG = (() => {
  const D = `กก.|kg
# กก.|# kg
ชิ้น|pcs
ใบ|pcs
เครื่อง|unit
# วัน|# days
## วัน|# # days
หน้าแรก|Home
เลือกบริษัท|Select company
กลุ่มเมนู|Menu groups
เมนูย่อย|Sub menu
ขาย|Sales
ซื้อ|Purchases
ภาษี|Tax
สต็อก|Stock
สินทรัพย์|Assets
บัญชี|Accounts
ตั้งค่า|Settings
เอกสารขาย|Sales documents
ลูกหนี้|Receivables
รายงานขาย|Sales report
ลูกค้า|Customers
เอกสารซื้อ|Purchase documents
เจ้าหนี้|Payables
รายงานซื้อ|Purchase report
ผู้ขาย|Vendors
ภาษีขาย|Output VAT
ภาษีซื้อ|Input VAT
ภ.พ.30|VAT return (PP30)
หัก ณ ที่จ่าย|Withholding tax
คงเหลือ|On hand
ต้นทุนขาย|Cost of sales
สินค้า|Products
ทะเบียนสินทรัพย์|Asset register
ค่าเสื่อมราคา|Depreciation
กระทบธนาคาร|Bank rec
สมุดรายวัน|Journal
รายการประจำ|Recurring
แยกประเภท|Ledger
งบทดลอง|Trial balance
งบการเงิน|Financial statements
ปิดงวด|Period close
ผังบัญชี|Chart of accounts
บริษัท|Company
พิมพ์ / PDF|Print / PDF
ส่งออก Excel|Export Excel
นำเข้า Excel|Import Excel
นำเข้าจาก Excel|Import from Excel
บันทึกแม่แบบ Excel|Save Excel template
ไฟล์ .xlsx หรือ .csv|.xlsx or .csv file
นำเข้า|Import
ใช้หัวคอลัมน์ตามแม่แบบ ระบบเพิ่มเฉพาะเมื่อทุกแถวถูกต้อง|Use the template headings. Rows are added only when every row is valid.
ใช้หัวคอลัมน์ตามแม่แบบ ระบบเพิ่มเฉพาะเมื่อทุกแถวถูกต้อง JV จะเข้าเป็นร่างให้ตรวจก่อน Post|Use the template headings. Rows are added only when every row is valid. Journals arrive as drafts for review before posting.
ตัวอย่างก่อนพิมพ์ (# หน้า)|Print preview (# pages)
ตัวอย่างก่อนพิมพ์|Print preview
บันทึก PDF|Save PDF
บันทึกแล้วเปิดไฟล์ PDF และกดพิมพ์จากโปรแกรมอ่านไฟล์|Save, open the PDF and print from your PDF viewer.
หน้า #|Page #
ปิด|Close
ยกเลิก|Cancel
บันทึก|Save
แก้ไข|Edit
ลบ|Delete
กลับ|Back
เปิด|Open
ล็อก|Lock
สร้าง|Create
ข้าม|Skip
อนุมัติ|Approve
ไม่อนุมัติ|Reject
งานที่รอทำ|To do
เมนูลัด|Shortcuts
ไม่มีงานค้าง|Nothing pending
เงินสดและเงินฝาก|Cash and bank
ลูกหนี้ค้างรับ|Outstanding receivables
เจ้าหนี้ค้างจ่าย|Outstanding payables
กำไร(ขาดทุน) ปีบัญชีนี้|Profit (loss) this fiscal year
ลูกหนี้เกินกำหนด|overdue receivables
เจ้าหนี้เกินกำหนด|overdue payables
เอกสารซื้อรออนุมัติ|purchase documents awaiting approval
ร่างที่ยังไม่ Post|unposted drafts
รายการประจำถึงกำหนด|recurring items due
ต้นทุนขายยังไม่ลงบัญชี|unposted cost items
ค่าเสื่อมเดือนนี้ยังไม่ลง|assets not yet depreciated this month
โลโก้บริษัท|Company logo
แสดงที่แถบหัว เอกสารทุกใบ และรายงานที่พิมพ์ ใช้ไฟล์ PNG หรือ JPG|Shown in the header, on every document and printed report. PNG or JPG.
เลือกรูปโลโก้|Choose logo image
ลบโลโก้|Remove logo
โลโก้ปัจจุบัน|Current logo
บันทึกโลโก้แล้ว|Logo saved
เปิดรูปนี้ไม่ได้|Cannot open this image
เลขที่|No.
วันที่|Date
เอกสาร|Document
ยอดรวม|Total
สถานะ|Status
ชื่อ|Name
รหัส|Code
หน่วย|Unit
จำนวน|Quantity
ราคา|Price
ราคาต่อหน่วย|Unit price
จำนวนเงิน|Amount
รายการ|Item
รายละเอียด|Description
เดบิต|Debit
เครดิต|Credit
รวม|Total
สุทธิ|Net
หมายเหตุ|Remark
เหตุผล|Reason
สาขา|Branch
ที่อยู่|Address
ประเภท|Type
แบบ|Form
คำอธิบาย|Description
มูลค่า|Value
สำนักงานใหญ่|Head office
ทั้งหมด|All
ไม่มี|None
ไม่มีรายการ|No entries
แสดง|Show
เดือน|Month
ตั้งแต่|From
ถึง|To
ณ วันที่|As of
เดือนก่อน|Previous month
เดือนถัดไป|Next month
แยกตาม|Group by
ร่าง|Draft
รอลูกค้าตอบ|Awaiting customer
ลูกค้าตกลง|Customer accepted
ลูกค้าไม่ตกลง|Customer declined
ออกใบแจ้งหนี้แล้ว|Invoiced
ชำระครบ|Paid in full
จ่ายครบ|Paid
ค้าง #|Due #
เกินกำหนด ค้าง #|Overdue, due #
ค้าง|Outstanding
ค้างชำระ|Outstanding
ค้างจ่าย|Payable
ค้างรับ|To receive
รออนุมัติ|Awaiting approval
อนุมัติแล้ว|Approved
ออก PO แล้ว|PO issued
ปิดแล้ว|Closed
ล็อกแล้ว|Locked
ยังไม่ล็อก|Not locked
ยังไม่ Post|Not posted
กลับรายการแล้ว|Reversed
จำหน่ายแล้ว|Disposed
รอรับของ|Awaiting goods
รับบางส่วน|Partly received
รับครบ รอใบแจ้งหนี้|Received, awaiting invoice
รับครบ ตั้งหนี้แล้ว|Received and billed
ตั้งหนี้ครบ|Fully billed
ใบเสนอราคา|Quotation
ใบแจ้งหนี้|Invoice
ใบเสร็จ|Receipt
ใบเสร็จรับเงิน|Receipt
ใบลดหนี้|Credit note
ใบกำกับภาษี|Tax invoice
เพิ่มใบเสนอราคา|New quotation
เพิ่มใบแจ้งหนี้|New invoice
ค้นหาเลขที่หรือชื่อลูกค้า|Search number or customer
ใบเสนอราคาใหม่|New quotation
ใบแจ้งหนี้ใหม่|New invoice
เลือกลูกค้า|Select customer
เพิ่มลูกค้า|Add customer
ยืนราคา (วัน)|Valid for (days)
เครดิต (วัน)|Credit (days)
ขายอะไร|Selling
สินค้า / บริการ|Goods / services
บริการ|Service
สินค้า / สิ่งของ|Goods
ยอดยกมา|Opening balance
ราคาและ VAT|Price and VAT
ราคายังไม่รวม VAT|Prices exclude VAT
ราคารวม VAT แล้ว|Prices include VAT
ไม่มี VAT|No VAT
ไม่มี VAT หรือขอคืนไม่ได้|No VAT or not claimable
บัญชีรายได้|Revenue account
บัญชีคู่กับลูกหนี้|Offset account for receivable
สินค้า: ระบบออกใบกำกับภาษีพร้อมใบแจ้งหนี้ ใช้วันที่ส่งมอบ|Goods: a tax invoice is issued with the invoice. Use the delivery date.
บริการ: ภาษีขายรอถึงกำหนด ระบบออกใบกำกับภาษีให้เมื่อรับเงิน|Services: VAT is deferred. The tax invoice is issued on receipt of payment.
ไม่มี VAT จึงไม่ออกใบกำกับภาษี|No VAT, so no tax invoice is issued.
สินค้าหรือบริการ|Product or service
เพิ่มรายการ|Add line
ส่วนลดท้ายบิล|Discount
ก่อน VAT|Before VAT
VAT #%|VAT #%
รวมทั้งสิ้น|Grand total
บันทึกใบเสนอราคา|Save quotation
ออกใบแจ้งหนี้|Issue invoice
ออกใบแจ้งหนี้และใบกำกับภาษี|Issue invoice and tax invoice
บันทึกร่าง|Save draft
ลบร่าง|Delete draft
รับเงิน|Receive payment
ลดหนี้|Credit note
ยกเลิกเอกสาร|Void document
ออกใบแจ้งหนี้อีกใบ|Invoice again
เกี่ยวข้อง:|Related:
เกี่ยวข้อง: รายการบัญชี|Related: journal
เกี่ยวข้อง: ใบแจ้งหนี้|Related: invoice
เกี่ยวข้อง: ใบเสนอราคา|Related: quotation
เกี่ยวข้อง: ตั้งหนี้|Related: bill
เกี่ยวข้อง: ใบขอซื้อ|Related: purchase request
เกี่ยวข้อง: ใบสั่งซื้อ|Related: purchase order
เกี่ยวข้อง: ใบรับสินค้า|Related: goods receipt
เกี่ยวข้อง: ใบสำคัญจ่าย|Related: payment voucher
เกี่ยวข้อง: ใบลดหนี้|Related: credit note
เกี่ยวข้อง: ใบลดหนี้ผู้ขาย|Related: vendor credit note
, รายการบัญชี|, journal
, ใบขอซื้อ|, purchase request
, ใบสั่งซื้อ|, purchase order
, ใบรับสินค้า|, goods receipt
, รับใบกำกับภาษีซื้อ|, input tax invoice
, ใบสำคัญจ่าย|, payment voucher
, ใบลดหนี้|, credit note
ลูกหนี้คงค้าง|Aged receivables
ลูกหนี้ตามใบแจ้งหนี้|Receivables per invoices
บัญชี # ใน GL|Account # in GL
บัญชี # และ # ใน GL|Accounts # and # in GL
ผลต่าง|Difference
ตรงกัน|Matched
ยังไม่ถึงกำหนด|Not yet due
เกิน # วัน|Over # days
เลขผู้เสียภาษี|Tax ID
สินค้า|Products
ออกใบเสร็จรับเงิน|Issue receipt
ยอดที่รับ|Amount received
เต็มจำนวน|Full amount
รายงานภาษีขาย|Output tax report
ลำดับ|#
รายงานภาษีซื้อ|Input tax report
รอใบกำกับภาษีจากผู้ขาย|Awaiting vendor tax invoices
รายการที่ต้องตรวจ|Items to check
ไม่รวมรายการปิดภาษีสิ้นเดือน:|Excluding month-end VAT closing:
วันที่ใบกำกับ|Tax invoice date
เลขที่ใบกำกับ|Tax invoice no.
ภาษีที่ต้องชำระ|VAT payable
เครดิตภาษียกไป|VAT credit carried forward
หัก ภาษีซื้อ|Less input VAT
หัก เครดิตภาษียกมา|Less VAT credit brought forward
ยอดนี้เฉพาะขายที่เสีย VAT #% ถ้ามียอดขายยกเว้นหรืออัตรา #% ให้เพิ่มในแบบเอง|Only #% VAT sales are included. Add exempt or #% sales on the form yourself.
ปิดภาษีเข้าเจ้าหนี้กรมสรรพากร|Close VAT to Revenue Department payable
ปิดภาษีเดือนนี้แล้วด้วย|VAT for this month closed by
ปิดภาษี|Close VAT
ปิดภาษี @|Close VAT @
โอนภาษีขาย # และภาษีซื้อ # เข้าบัญชีเจ้าหนี้กรมสรรพากร ณ วันที่ @ หลังจากนี้ถ้ามีเอกสารเพิ่มในเดือนนี้ ต้องกลับรายการแล้วปิดใหม่|Transfer output VAT # and input VAT # to the Revenue Department payable on @. If more documents are added to this month, reverse and close again.
ภ.ง.ด.# (บุคคลธรรมดา)|PND# (individuals)
ภ.ง.ด.# (นิติบุคคล)|PND# (juristic persons)
บุคคลธรรมดา (ภ.ง.ด.#)|Individual (PND#)
นิติบุคคล (ภ.ง.ด.#)|Juristic person (PND#)
ภ.ง.ด.#|PND#
หักไว้ตามใบสำคัญจ่าย|Withheld per payment vouchers
วันที่จ่าย|Payment date
เลขที่ # ทวิ|# Bis certificate no.
พิมพ์ # ทวิ|Print # Bis
เงินได้|Income
ค่าจ้างทำของ / ค่าบริการ #%|Service / hire of work #%
ค่าวิชาชีพอิสระ #%|Professional fee #%
ค่าเช่า #%|Rent #%
ค่าโฆษณา #%|Advertising #%
ค่าขนส่ง #%|Transport #%
ไม่หัก|No withholding
เพิ่มใบขอซื้อ|New purchase request
เพิ่มใบสั่งซื้อ|New purchase order
เพิ่ม Other Invoice|New other invoice
ค้นหาเลขที่ เลขที่ของผู้ขาย หรือชื่อ|Search number, vendor ref or name
เลขที่ผู้ขาย|Vendor ref
ใบขอซื้อ|Purchase request
ใบสั่งซื้อ|Purchase order
ใบรับสินค้า|Goods receipt
ใบสำคัญจ่าย|Payment voucher
ใบลดหนี้ผู้ขาย|Vendor credit note
รับใบกำกับภาษีซื้อ|Input tax invoice
ใบขอซื้อใหม่|New purchase request
ใบสั่งซื้อใหม่|New purchase order
ผู้ขอซื้อ / แผนก|Requester / department
เลือกผู้ขาย|Select vendor
เพิ่มผู้ขาย|Add vendor
ซื้ออะไร|Buying
ลงบัญชี|Post
ราคาประมาณ|Est. price
เหตุผลที่ขอซื้อ|Reason for request
ประมาณการ|Estimate
บันทึกรออนุมัติ|Save for approval
บันทึกรออนุมัติแล้ว|Saved for approval
ออกใบสั่งซื้อ|Create purchase order
ถอนอนุมัติ|Withdraw approval
บันทึก Purchase Invoice|Record purchase invoice
รับสินค้า|Receive goods
ปิด PO ไม่รับเพิ่ม|Close PO
เปิด PO อีกครั้ง|Reopen PO
วันที่รับ|Receipt date
เลขที่ใบส่งของ|Delivery note no.
สั่ง|Ordered
รับแล้ว|Received
รับครั้งนี้|This receipt
บันทึกรับสินค้า|Save goods receipt
มูลค่าที่รับ|Value received
เลขที่ใบแจ้งหนี้ผู้ขาย|Vendor invoice no.
ใบรับสินค้าที่อยู่ในใบแจ้งหนี้นี้|Goods receipts on this invoice
มูลค่าก่อน VAT ตามใบแจ้งหนี้|Amount before VAT per invoice
VAT ตามใบแจ้งหนี้|VAT per invoice
ได้รับแล้ว ใช้เป็นภาษีซื้อเดือนนี้|Received, claim this month
ยังไม่ได้รับ พักไว้ก่อน|Not yet received, hold
เลขที่ใบกำกับภาษี|Tax invoice no.
วันที่ใบกำกับภาษี|Tax invoice date
ตามใบรับสินค้า|Per goods receipts
ต่างจากใบรับสินค้า|Difference from receipts
เกิน PO|Over PO
อนุมัติและตั้งหนี้|Approve and post bill
บัญชีเจ้าหนี้|Payable account
VAT ตามใบ (เว้นว่าง = คำนวณให้)|VAT per invoice (blank = calculate)
หนี้ยกมา: เลือกบัญชีกำไรสะสม และไม่มี VAT แทนการใส่เจ้าหนี้ใน JV ยอดยกมา|Opening payables: choose retained earnings with no VAT, instead of putting payables in the opening JV.
รหัสหรือชื่อบัญชี|Account code or name
จ่ายเงิน|Pay
จ่ายจาก|Pay from
วิธีจ่าย|Method
โอนเงิน|Transfer
เช็ค|Cheque
เงินสด|Cash
เลขที่เช็ค / อ้างอิง|Cheque no. / reference
ค่าธรรมเนียมที่เราจ่าย|Bank fee paid by us
ยอดที่จ่ายหนี้|Amount settled
ยอดที่หัก|Amount withheld
เลขที่ใบกำกับภาษี (ถ้าได้รับแล้ว)|Tax invoice no. (if received)
ครบกำหนด @|Due @
ตัดหนี้|Settled
เงินออกจากบัญชี|Cash out
ใช้ภาษีซื้อ|Input VAT claimed
อนุมัติและบันทึกจ่าย|Approve and pay
รับใบลดหนี้|Vendor credit note
รับใบกำกับภาษี|Receive tax invoice
รับใบลดหนี้ของ #|Credit note for #
ลดได้ไม่เกินยอดค้าง ก่อน VAT #|Up to the outstanding amount before VAT: #
เลขที่ใบลดหนี้ผู้ขาย|Vendor credit note no.
มูลค่าที่ลด ก่อน VAT|Reduction before VAT
ลดจากบัญชี|Reduce account
บันทึกใบลดหนี้|Save credit note
ออกใบลดหนี้|Issue credit note
ลดหนี้ #|Credit note for #
เช่น รับคืนสินค้า คำนวณราคาผิด|e.g. goods returned, pricing error
รับใบกำกับภาษีของ #|Tax invoice for #
VAT ตามใบกำกับ|VAT per tax invoice
ใช้เป็นภาษีซื้อวันที่|Claim as input VAT on
บันทึกภาษีซื้อ|Save input VAT
จำนวนสินค้าที่รับคืนเข้าสต็อก (เว้นว่างถ้าลดราคาอย่างเดียว)|Quantity returned to stock (leave blank for a price reduction)
รอใบกำกับภาษีซื้อ VAT #|Awaiting input tax invoice, VAT #
เจ้าหนี้คงค้าง|Aged payables
ใบสำคัญจ่ายรออนุมัติ|Payments awaiting approval
เจ้าหนี้ตามบิล|Payables per bills
ไม่มีเจ้าหนี้คงค้าง|No outstanding payables
PO ค้างรับ|Open purchase orders
รับของแล้ว รอใบแจ้งหนี้|Received, not yet invoiced
บัญชี # ใน GL # ตรงกับรายการนี้|Account # in GL # agrees with this list
รวม (หักใบลดหนี้แล้ว)|Total (net of credit notes)
ประเภทผู้ขาย|Vendor type
ชื่อผู้ขาย|Vendor name
แก้ไขผู้ขาย|Edit vendor
เลขผู้เสียภาษี # หลัก|Tax ID (# digits)
สินค้าคงเหลือ|Inventory
ยอดยกมา / นับเกิน|Opening / count gain
เบิก / ตัดออก|Issue / write off
เบิก / ตัดสินค้าออก|Issue / write off stock
ลงบัญชีต้นทุน|Post cost of sales
ต้นทุนยังไม่ลงบัญชี # รายการ สุทธิ|# unposted cost items, net
ลงบัญชีต้นทุนแล้ว|Cost of sales posted
มูลค่าตาม FIFO|FIFO value
ผลต่างนอกเหนือจากรายการรอลงบัญชี|Difference beyond unposted items
ต้นทุนเฉลี่ย|Average cost
มีสินค้าติดลบ คือขายก่อนบันทึกรับของ ต้นทุนส่วนนั้นจะคิดเมื่อรับของเข้า|Some stock is negative (sold before receipt). That cost is calculated when the goods arrive.
ชั้นต้นทุนที่เหลือ|Remaining cost layers
ความเคลื่อนไหว|Movements
รับเมื่อ|Received
รับ|In
เหลือ|Left
มูลค่าเหลือ|Value left
ต้นทุน|Cost
ต้นทุนขาย (Applied Cost)|Applied cost
ยอดขายสินค้า|Goods sales
ต้นทุนขาย FIFO|FIFO cost
กำไรขั้นต้น #%|Gross profit #%
กำไร|Profit
ยอดขาย|Sales
ตัดจากชั้น|Applied from layer
ตัดสต็อกเฉพาะรายการในเอกสารที่ใช้ชื่อตรงกับสินค้าในทะเบียนนี้ บริการและของใช้สิ้นเปลืองไม่ต้องเพิ่ม|Stock moves only for lines whose name matches a product here. Services and consumables need not be added.
เพิ่มสินค้า|Add product
ราคาขาย|Sales price
ราคาซื้อ|Purchase price
รับสินค้าตาม #|Goods received per #
กระทบยอดธนาคาร|Bank reconciliation
บัญชีธนาคาร|Bank account
ยังไม่ได้กระทบยอดเดือนนี้|This month is not reconciled yet
เริ่มกระทบยอด @|Start reconciliation @
เริ่มกระทบยอด|Start reconciliation
จับคู่อัตโนมัติ|Auto match
นำเข้า statement|Import statement
เพิ่มรายการเอง|Add line manually
แก้ยอดคงเหลือ|Edit balances
ลบเดือนนี้|Delete this month
ยอดตาม statement|Statement balance
ยอดคงเหลือตาม statement|Statement balances
ยอดคงเหลือต้นเดือนตาม statement|Statement opening balance
ยอดคงเหลือสิ้นเดือนตาม statement|Statement closing balance
บวกลบ รายการในบัญชีที่ธนาคารยังไม่ผ่าน|Plus/minus items in books not yet at bank
ยอดธนาคารหลังปรับ|Adjusted bank balance
ยอดตาม GL|GL balance
บวกลบ รายการธนาคารที่ยังไม่ลงบัญชี|Plus/minus bank items not yet booked
ยอดบัญชีหลังปรับ|Adjusted book balance
กระทบยอดตรงกัน|Reconciled
ยอดตรง แต่ยังมี # รายการธนาคารรอลงบัญชีหรือจับคู่|Balances agree, but # bank lines still need posting or matching
ผลต่างที่ยังอธิบายไม่ได้ #|Unexplained difference #
ยังกระทบยอดไม่สมบูรณ์|Reconciliation incomplete
ยอดต้นเดือน # บวกรายการใน statement # ไม่เท่ากับยอดสิ้นเดือน # ต่าง # ตรวจว่านำเข้าครบ|Opening # plus statement lines # does not equal closing #; difference #. Check the import is complete.
ยอดต้นเดือน - บวกรายการใน statement # ไม่เท่ากับยอดสิ้นเดือน - ต่าง # ตรวจว่านำเข้าครบ|Opening plus statement lines # does not equal closing; difference #. Check the import is complete.
ใน statement แต่ยังไม่จับคู่ (#)|On statement, not matched (#)
ในบัญชีแต่ธนาคารยังไม่ผ่าน (#)|In books, not at bank (#)
จับคู่แล้ว (#)|Matched (#)
จับคู่|Match
จับคู่ #|Match #
ยกเลิกคู่|Unmatch
ดอกเบี้ย|Interest
ค่าธรรมเนียม|Fee
ต้นเดือน|Opening
สิ้นเดือน|Closing
หรือวางข้อมูลจาก Excel|or paste from Excel
ไฟล์ statement (.csv)|Statement file (.csv, .xlsx)
วันที่, รายการ, ถอน, ฝาก, คงเหลือ|date, description, withdrawal, deposit, balance
บัญชีคู่|Offset account
ใช้กับค่าธรรมเนียม ดอกเบี้ย หรือโอนระหว่างบัญชี ถ้าเป็นการรับชำระหรือจ่ายบิล ให้ทำที่ใบเสร็จหรือใบสำคัญจ่าย แล้วค่อยจับคู่|For fees, interest or transfers. For customer receipts or bill payments, record a receipt or payment voucher first, then match.
เพิ่มสินทรัพย์|Add asset
ราคาทุน|Cost
ค่าเสื่อมสะสม|Accumulated depreciation
มูลค่าสุทธิ|Net book value
เทียบกับ GL|Against GL
ไม่ตรง|Mismatch
ซื้อแล้ว ยังไม่ขึ้นทะเบียน|Purchased, not yet registered
ขึ้นทะเบียน|Register
เริ่มใช้|In service
อายุใช้งาน|Useful life
ราคาซาก|Salvage value
ค่าเสื่อมสะสมที่ลงบัญชีแล้ว|Depreciation posted to date
ตารางค่าเสื่อมรายปีปฏิทิน|Depreciation by calendar year
ปี|Year
ค่าเสื่อม|Depreciation
สะสม|Accumulated
จำหน่าย / ตัดออก|Dispose / write off
ยกเลิกการจำหน่าย|Undo disposal
ค่าเสื่อมที่จะลง|Depreciation to post
ลงบัญชีค่าเสื่อม|Post depreciation
ยอดรวมค่าเสื่อมของเดือนก่อนหน้าที่ยังไม่ได้ลงด้วย|Includes unposted depreciation from earlier months
ไม่มีค่าเสื่อมรอลงบัญชี|No depreciation to post
ที่ลงบัญชีแล้ว|Posted
ถึงกำหนด|Due
ที่ตั้งไว้|Templates
ได้เป็น|Creates
ทุกวันที่|Day of month
ช่วง|Period
@ ถึง ไม่กำหนด|@ onwards
@ ถึง @|@ to @
ตั้งจากเอกสารที่ทำไว้แล้ว: เปิด JV ใบแจ้งหนี้ หรือ Other Invoice แล้วกด "ตั้งเป็นรายการประจำ"|Set up from an existing document: open a JV, invoice or other invoice and press "Make recurring".
ตั้งเป็นรายการประจำ|Make recurring
สร้างทั้งหมด (#)|Create all (#)
รายการบัญชี (JV)|Journal entry (JV)
ร่างใบแจ้งหนี้|Draft invoice
ร่าง Other Invoice|Draft other invoice
ยังไม่มี|None yet
เพิ่ม JV|New JV
ค้นหาเลขที่ คำอธิบาย หรือรหัสบัญชี|Search number, description or account
รายวันทั่วไป|General journal
ปรับปรุง|Adjustment
เบิกสินค้า|Stock issue
สินค้าเข้า|Stock in
ปิดบัญชี|Closing
รับใบกำกับภาษีซื้อ|Input tax invoice
ใบลดหนี้จากผู้ขาย|Vendor credit note
คัดลอกเป็นใบใหม่|Copy to new
กลับรายการ|Reverse
กลับไปสมุดรายวัน|Back to journal
เปิดเอกสาร|Open document
บัญชีแยกประเภท|General ledger
คงเหลือ Dr|Balance Dr
คงเหลือ Cr|Balance Cr
ยกมา Dr|Opening Dr
ยกมา Cr|Opening Cr
รวม (เท่ากัน)|Total (balanced)
งบกำไรขาดทุน|Profit and loss
งบฐานะการเงิน|Balance sheet
รายได้|Revenue
ค่าใช้จ่าย|Expenses
รวมรายได้|Total revenue
รวมค่าใช้จ่าย|Total expenses
กำไรสุทธิ|Net profit
ขาดทุนสุทธิ|Net loss
หนี้สิน|Liabilities
ส่วนของเจ้าของ|Equity
รวมสินทรัพย์|Total assets
รวมหนี้สิน|Total liabilities
รวมส่วนของเจ้าของ|Total equity
รวมหนี้สินและส่วนของเจ้าของ|Total liabilities and equity
กำไร(ขาดทุน)ที่ยังไม่ปิดบัญชี|Profit (loss) not yet closed
งวด|Period
ก่อนปิดบัญชี|Before closing
ปีก่อน|Previous year
ปีถัดไป|Next year
ปิดบัญชีสิ้นปี|Year-end closing
สร้างรายการปิดบัญชี|Create closing entry
ปิดแล้วด้วย|Closed by
โอนรายได้และค่าใช้จ่ายเข้าบัญชี # กำไร(ขาดทุน)สะสม ณ วันที่ @|Transfer revenue and expenses to # Retained earnings on @
รอบบัญชี @ ถึง @ งวดที่ล็อกแล้ว Post เพิ่มไม่ได้|Fiscal year @ to @. Locked periods cannot be posted to.
เพิ่มบัญชี|Add account
ชื่อบัญชี|Account name
เพิ่มบริษัท|Add company
วิธีคิดต้นทุนสินค้า|Inventory costing method
บัญชีกำไรสะสม|Retained earnings account
ล็อกถึง|Locked through
เดือนเริ่มรอบบัญชี|Fiscal year start month
จดทะเบียนแล้ว|Registered
ข้อมูลสำรอง|Backup
ไฟล์มีผังบัญชี ลูกค้า ผู้ขาย เอกสารขายและซื้อ สินค้า กระทบยอดธนาคาร สินทรัพย์ รายการประจำ และ JV ทั้งหมดของบริษัทนี้|Contains this company's chart of accounts, customers, vendors, sales and purchase documents, products, bank reconciliations, assets, recurring templates and journals.
บันทึกไฟล์สำรอง|Save backup file
ลบบริษัท|Delete company
ลบถาวร|Delete permanently
เริ่มจากเพิ่มบริษัทแรก|Start by adding your first company
แต่ละบริษัทมีผังบัญชี สมุดรายวัน และงวดบัญชีแยกกัน ระบบใส่ผังบัญชีมาตรฐานให้แล้วแก้ได้ทีหลัง|Each company has its own chart of accounts, journals and periods. A standard chart is added and can be edited later.
ลองกับบริษัทตัวอย่าง|Try a sample company
กำลังเปิดสมุดบัญชี…|Opening books…
กำลังเปิดข้อมูล…|Loading…
เงินสด|Cash
เงินฝากธนาคาร - กระแสรายวัน|Bank - current account
เงินฝากธนาคาร - ออมทรัพย์|Bank - savings account
ลูกหนี้การค้า|Trade receivables
ลูกหนี้อื่น|Other receivables
ภาษีซื้อยังไม่ถึงกำหนด|Input VAT not yet due
ภาษีถูกหัก ณ ที่จ่าย|Withholding tax receivable
ค่าใช้จ่ายจ่ายล่วงหน้า|Prepaid expenses
ค่าเบี้ยประกันจ่ายล่วงหน้า|Prepaid insurance
เงินมัดจำจ่าย|Deposits paid
ที่ดิน|Land
อาคาร|Buildings
ค่าเสื่อมราคาสะสม - อาคาร|Accumulated depreciation - buildings
อุปกรณ์และเครื่องใช้สำนักงาน|Office equipment
ค่าเสื่อมราคาสะสม - อุปกรณ์|Accumulated depreciation - equipment
ยานพาหนะ|Vehicles
ค่าเสื่อมราคาสะสม - ยานพาหนะ|Accumulated depreciation - vehicles
เจ้าหนี้การค้า|Trade payables
เจ้าหนี้อื่น|Other payables
รับของรอใบแจ้งหนี้|Goods received not invoiced
ค่าใช้จ่ายค้างจ่าย|Accrued expenses
เงินรับล่วงหน้า|Advances received
ภาษีขายยังไม่ถึงกำหนด|Output VAT not yet due
เจ้าหนี้กรมสรรพากร|Revenue Department payable
ภาษีหัก ณ ที่จ่ายค้างนำส่ง|Withholding tax payable
ประกันสังคมค้างจ่าย|Social security payable
ภาษีเงินได้ค้างจ่าย|Income tax payable
เงินกู้ยืมระยะยาว|Long-term loans
ทุนจดทะเบียนชำระแล้ว|Paid-up capital
กำไร(ขาดทุน)สะสม|Retained earnings
รายได้จากการขาย|Sales revenue
รายได้ค่าบริการ|Service revenue
รับคืนและส่วนลดจ่าย|Sales returns and discounts
ดอกเบี้ยรับ|Interest income
กำไรจากการขายสินทรัพย์|Gain on asset disposal
รายได้อื่น|Other income
ต้นทุนบริการ|Cost of services
เงินเดือนและค่าแรง|Salaries and wages
เงินสมทบประกันสังคม|Social security contributions
ค่าเช่า|Rent
ค่าน้ำค่าไฟ|Utilities
ค่าโทรศัพท์และอินเทอร์เน็ต|Telephone and internet
ค่าขนส่ง|Transport
ค่าวัสดุสำนักงาน|Office supplies
ค่าซ่อมแซม|Repairs
ค่าเบี้ยประกัน|Insurance
ค่าทำบัญชีและสอบบัญชี|Accounting and audit fees
ค่าธรรมเนียมธนาคาร|Bank charges
ค่าเบ็ดเตล็ด|Miscellaneous
ค่าใช้จ่ายเบ็ดเตล็ด|Miscellaneous expenses
ขาดทุนจากการขายสินทรัพย์|Loss on asset disposal
ดอกเบี้ยจ่าย|Interest expense
ภาษีเงินได้นิติบุคคล|Corporate income tax
ม.ค.|Jan
ก.พ.|Feb
มี.ค.|Mar
เม.ย.|Apr
พ.ค.|May
มิ.ย.|Jun
ก.ค.|Jul
ส.ค.|Aug
ก.ย.|Sep
ต.ค.|Oct
พ.ย.|Nov
ธ.ค.|Dec
ข้อมูลยังโหลดไม่ครบ รอสักครู่แล้วลองใหม่|Still loading. Wait a moment and try again.
ข้อมูลยังโหลดไม่ครบ|Still loading
มีคนกำลังออกเลขเอกสารอยู่ ลองใหม่อีกครั้ง|Someone is issuing a number. Try again.
พื้นที่เก็บข้อมูลเต็ม บันทึกไม่ได้|Storage is full. Cannot save.
คุณไม่มีสิทธิ์บันทึก หรือข้อมูลไม่ถูกต้อง|You cannot save here, or the data is invalid.
บันทึกไม่สำเร็จ ลองใหม่อีกครั้ง|Could not save. Try again.
ไม่ได้บันทึกไฟล์|File was not saved
รายการนี้กลับไปแล้ว|Already reversed
ใส่ชื่อบริษัท|Enter the company name
เลขผู้เสียภาษีต้องมี 13 หลัก|Tax ID must be 13 digits
ชื่อไม่ตรง|Name does not match
ใบนี้ Post แล้ว แก้ไม่ได้|Posted entries cannot be edited
ใบนี้ Post แล้ว ลบไม่ได้|Posted entries cannot be deleted
บันทึกร่างแล้ว|Draft saved
Post แล้ว เลขที่ #|Posted, no. #
วันที่ต้องไม่ก่อนใบเดิม|Date cannot be before the original
กลับรายการแล้ว เลขที่ #|Reversed, no. #
รหัสใช้ได้เฉพาะตัวเลข ตัวอักษรอังกฤษ และขีด|Codes use digits, English letters and hyphens only
มีรหัสนี้แล้ว|This code already exists
ใส่ชื่อบัญชี|Enter the account name
บัญชีกำไรสะสมปิดใช้งานไม่ได้|The retained earnings account cannot be disabled
งวดสุดท้ายของปีล็อกอยู่ ให้เปิดงวดก่อน|The last period of the year is locked. Unlock it first.
ยังมีร่างที่ไม่ได้ Post ในปีนี้|There are unposted drafts in this year
ไม่มียอดรายได้หรือค่าใช้จ่ายให้ปิด|No revenue or expense to close
ปีนี้ปิดแล้ว|This year is already closed
ปิดบัญชีแล้ว เลขที่ #|Closed, no. #
บันทึกหรือปิดเอกสารที่ค้างอยู่ก่อนเปลี่ยนบริษัท|Save or close the open document before switching company
ใส่วันที่ให้ถูกต้อง|Enter a valid date
จำนวนวันต้องเป็นตัวเลข 0-999|Days must be a number 0-999
ใส่ชื่อสินค้าหรือบริการ|Enter a product or service name
จำนวนไม่ถูกต้อง|Invalid quantity
ราคาไม่ถูกต้อง|Invalid price
ใส่อย่างน้อย # รายการ|Enter at least # line
ส่วนลดไม่ถูกต้อง|Invalid discount
ยอดรวมต้องมากกว่า 0|Total must be more than 0
ใส่ชื่อลูกค้า|Enter the customer name
จำนวนวันต้องเป็นตัวเลข|Days must be a number
มีลูกค้าชื่อและสาขานี้แล้ว|A customer with this name and branch exists
บันทึกหรือปิดเอกสารที่ค้างอยู่ก่อน|Save or close the open document first
บันทึกแล้ว เลขที่ #|Saved, no. #
ใส่เลขผู้เสียภาษีของบริษัทที่เมนูบริษัทก่อนออกใบกำกับภาษี|Add the company's tax ID under Company before issuing a tax invoice
ใส่ที่อยู่ลูกค้าก่อน เพราะใบกำกับภาษีต้องมี|Add the customer's address first; tax invoices require it
ออกเอกสารแล้ว เลขที่ #|Issued, no. #
งวดของเอกสารนี้ล็อกแล้ว ยกเลิกไม่ได้ ให้ใช้ใบลดหนี้ในงวดปัจจุบัน|This period is locked. Use a credit note in the current period.
มีเอกสารอื่นอ้างถึงใบนี้แล้ว|Another document now refers to this one
ยกเลิกแล้ว|Voided
ใส่จำนวนเงินให้ถูกต้อง|Enter a valid amount
ใส่เหตุผล|Enter a reason
วันที่ต้องไม่ก่อนใบแจ้งหนี้|Date cannot be before the invoice
ออกแล้ว เลขที่ #|Issued, no. #
ออกใบเสร็จแล้ว เลขที่ #|Receipt issued, no. #
ยกเลิก * ก่อน|Void * first
ยกเลิก #?|Void #?
ยกเลิก #|Void #
เกินยอดค้าง ก่อน VAT #|Exceeds outstanding before VAT #
ใส่ชื่อ|Enter a name
วันที่รับก่อนวันที่ PO|Receipt date is before the PO date
รับเกินค้างรับ #|More than the open quantity #
ใส่จำนวนที่รับอย่างน้อย # รายการ|Enter at least # received quantity
มูลค่าที่รับเป็น 0|Received value is 0
ใส่เลขที่ใบแจ้งหนี้ของผู้ขาย|Enter the vendor invoice number
ใบแจ้งหนี้ * ของผู้ขายรายนี้ตั้งหนี้ไปแล้ว|Invoice * from this vendor is already recorded
ใส่มูลค่าก่อน VAT|Enter the amount before VAT
VAT ไม่ถูกต้อง|Invalid VAT
VAT ต่างจาก #% ของมูลค่า (#) เกิน # บาท|VAT differs from #% of the amount (#) by more than # baht
เลือกใบรับสินค้าอย่างน้อย # ใบ|Select at least # goods receipt
วันที่ใบแจ้งหนี้ก่อนวันที่รับสินค้า|Invoice date is before the goods receipt
เลือกบัญชีจากผังบัญชี|Choose an account from the chart
ใส่จำนวนเงิน|Enter an amount
ใส่จำนวนเงินก่อนบันทึก|Enter an amount before saving
VAT ต่างจากที่คำนวณได้ (#) เกิน # บาท|VAT differs from the calculated # by more than # baht
ใส่เลขผู้เสียภาษีของบริษัทที่เมนูบริษัทก่อน|Add the company's tax ID under Company first
ใช้เลขใบกำกับภาษีซ้ำกันหลายบิล|The same tax invoice number is used on several bills
หัก ณ ที่จ่ายต้องมีเลขผู้เสียภาษีและที่อยู่ผู้ขาย แก้ที่เมนูผู้ขายก่อน|Withholding needs the vendor's tax ID and address. Update the vendor first.
ยอดไม่ตรงกับใบรับสินค้า ให้ติดต่อผู้ขาย หรือติ๊กยอมรับผลต่าง|Amount differs from the goods receipts. Contact the vendor or accept the difference.
ยอดเกิน PO ให้ติดต่อผู้ขาย หรือติ๊กยอมรับผลต่าง|Amount exceeds the PO. Contact the vendor or accept the difference.
ตรวจกับผู้ขายแล้ว ยอมรับผลต่าง # และปรับเข้า # สินค้าคงเหลือ|Checked with the vendor: accept difference # into # Inventory
ตรวจกับผู้ขายแล้ว ยอมรับผลต่าง - และปรับเข้า # สินค้าคงเหลือ|Checked with the vendor: accept difference into # Inventory
ใส่ผู้ขอซื้อหรือแผนก|Enter the requester or department
ใส่ชื่อผู้ขาย|Enter the vendor name
มีผู้ขายชื่อและสาขานี้แล้ว|A vendor with this name and branch exists
งวดของเอกสารนี้ล็อกแล้ว ต้องเปิดงวดก่อนจึงยกเลิกได้|This period is locked. Unlock it before voiding.
ใส่เลขที่และเหตุผล|Enter the number and reason
วันที่ต้องไม่ก่อนวันที่บิล|Date cannot be before the bill
ใบลดหนี้เลขนี้บันทึกไปแล้ว|This credit note number is already recorded
VAT ต้องไม่เกิน #|VAT cannot exceed #
เดือนนี้ปิดภาษีแล้ว|VAT for this month is already closed
ภาษียังไม่ตรงกับ GL|VAT does not yet agree with the GL
ปิดภาษีแล้ว เลขที่ #|VAT closed, no. #
ใส่รหัสและชื่อสินค้า|Enter the product code and name
มีรหัสหรือชื่อนี้แล้ว|This code or name already exists
ไม่มีรายการรอลงบัญชี|Nothing to post
งวดปัจจุบันล็อกอยู่ ให้เปิดงวดก่อน|The current period is locked. Unlock it first.
ใส่ยอดคงเหลือให้ถูกต้อง|Enter a valid balance
เพิ่มสินค้าที่เมนูสินค้าก่อน|Add a product first
ใส่วันที่|Enter a date
งวดของวันที่นี้ล็อกแล้ว|The period for this date is locked
คงเหลือ # ตัดออกเกินไม่ได้|On hand #; cannot issue more
บันทึกแล้ว เลขที่ # กดลงบัญชีต้นทุนเพื่อลง GL|Saved, no. #. Press Post cost of sales to update the GL.
ใส่มูลค่า|Enter the value
งวดของเอกสารนี้ล็อกแล้ว|This document's period is locked
เลือกไฟล์หรือวางข้อมูล|Choose a file or paste data
จับคู่ได้ # รายการ|Matched # lines
ไม่พบคู่ที่ยอดเท่ากัน|No equal amounts found
ไม่มีรายการในบัญชีที่ค้างอยู่ฝั่งเดียวกัน ใช้ปุ่มลงบัญชีแทน|No open book entries on the same side. Use Post instead.
ที่เลือกรวม # ไม่เท่ากับ #|Selected total # does not equal #
ใส่รหัสและชื่อ|Enter code and name
ใส่วันที่เริ่มใช้|Enter the in-service date
ใส่ราคาทุน|Enter the cost
อายุใช้งานต้องเป็นจำนวนปี 0-60|Useful life must be 0-60 years
ราคาซากและค่าเสื่อมยกมารวมกันต้องไม่เกินราคาทุน|Salvage plus opening depreciation cannot exceed cost
เลือกบัญชีค่าเสื่อมสะสม|Choose an accumulated depreciation account
ใส่วันที่ของยอดค่าเสื่อมยกมา|Enter the date of the opening depreciation
วันที่ต้องเป็น 1-31|Day must be 1-31
ใส่เดือนให้ถูกต้อง|Enter valid months
เดือนสุดท้ายต้องไม่ก่อนเดือนแรก|End month cannot be before start month
วันที่ต้องไม่ก่อนวันเริ่มใช้|Date cannot be before the in-service date
ลงค่าเสื่อมของสินทรัพย์นี้ถึงเดือนนั้นแล้ว ให้ยกเลิกค่าเสื่อมเดือนนั้นก่อน|This asset is already depreciated for that month. Undo that depreciation first.
จำหน่ายไปแล้ว|Already disposed
งวดนี้ล็อกแล้ว|This period is locked
ลงบัญชีแล้ว เลขที่ #|Posted, no. #
ตั้งแล้ว ดูที่เมนูบัญชี > รายการประจำ|Saved. See Accounts > Recurring.
สร้างแล้ว # รายการ|Created # items
สร้างแล้ว # รายการ ร่างอยู่ที่เอกสารขายหรือเอกสารซื้อ|Created # items. Drafts are under sales or purchase documents.
งวดของรายการนี้ล็อกแล้ว|This entry's period is locked
ไม่ใช่ไฟล์ .xlsx|Not an .xlsx file
ไม่พบชีตในไฟล์|No sheet found in the file
สร้างตัวอย่างในเบราว์เซอร์นี้ไม่ได้ ลองเปิดด้วย Chrome หรือ Edge|This browser cannot create the preview. Try Chrome or Edge.
ซ้ำในไฟล์|Duplicate in file
ต้องมีรหัส ชื่อ และประเภท A L E R X|Code, name and type A L E R X are required
ใส่เลขกลุ่มในช่อง "ใบที่"|Enter a group number in the first column
จำนวนเงินไม่ถูกต้อง|Invalid amount
เลือกไฟล์ก่อน|Choose a file first
ไม่มีข้อมูลในไฟล์|The file has no data
นำเข้าได้ครั้งละไม่เกิน # แถว|At most # rows per import
นำเข้า # รายการแล้ว|Imported # items
ใส่ยอดรับอย่างน้อย # ใบแจ้งหนี้|Enter an amount for at least # invoice
รับเกินยอดค้าง #|More than the outstanding #
หัก ณ ที่จ่ายเกินยอดรับ|Withholding exceeds the amount received
วันที่รับเงินก่อนวันที่ใบแจ้งหนี้|Receipt date is before the invoice date
ค่าธรรมเนียมไม่ถูกต้อง|Invalid fee
ยอดเข้าบัญชีติดลบ|Net to bank is negative
ใส่ยอดจ่ายอย่างน้อย # บิล|Enter a payment for at least # bill
จ่ายเกินยอดค้าง #|More than the outstanding #
หัก ณ ที่จ่ายเกินฐาน|Withholding exceeds the base
เลือกประเภทเงินได้|Choose the income type
วันที่จ่ายก่อนวันที่บิล|Payment date is before the bill date
งวดของวันที่นี้ล็อกแล้ว ให้ใช้วันที่ในงวดที่ยังเปิด|That period is locked. Use a date in an open period.
ใส่คำอธิบายรายการ|Enter a description
ต้องมีอย่างน้อย # บรรทัด|At least # lines are required
เดบิตกับเครดิตต่างกัน #|Debits and credits differ by #
ปิดโดยไม่บันทึก?|Close without saving?
สิ่งที่พิมพ์ในหน้านี้จะหายไป|What you typed here will be lost.
ปิดโดยไม่บันทึก|Close without saving
ลบร่างนี้?|Delete this draft?
ร่างที่ลบแล้วกู้คืนไม่ได้|A deleted draft cannot be recovered.
ยกเลิก *?|Void *?
ลบสินทรัพย์นี้?|Delete this asset?
ลบรายการประจำนี้?|Delete this recurring template?
เอกสารที่สร้างไปแล้วไม่ถูกลบ|Documents already created are kept.
สินค้า / บริการ|Goods / services
ยอดคงเหลือ|Balance
ณ วันที่ @|As of @
วันที่ @ มูลค่า #|Date @, value #
@ ยอดยกมา|@ opening balance
@ # # ยอดยกมา|@ # # opening balance
@ รับเปิดบัญชี เลือกได้หลายใบ ยอดรวมต้องเท่ากัน|@ account opening. You can select several; totals must be equal.
@: สุทธิ # ลงวันที่ @|@: net #, dated @
จาก #|of #
จำนวน #|Quantity #
จำนวนเงิน #|Amount #
ราคา #|Price #
ราคาต่อหน่วย #|Unit price #
รายการ #|Item #
รายละเอียด #|Description #
ลงบัญชี #|Account #
ลบรายการ #|Remove line #
หน่วย #|Unit #
บัญชี #|Account #
ยังไม่มีของ #|No stock #
นำเข้า # รายการ|Import # items
ภ.พ.@|PP30 @
ภ.พ.# @|PP# @
ภาษีขาย @|Output VAT @
ภาษีซื้อ @|Input VAT @
ค่าเสื่อมราคา @|Depreciation @
หัก ณ ที่จ่าย @|Withholding tax @
ต้นทุนขาย FIFO @|FIFO cost of sales @
ไม่มีรายการใหม่ของ @ (เดือนอื่น # ซ้ำ # อ่านไม่ได้ #)|No new lines for @ (other months #, duplicates #, unreadable #)
ผู้จัดทำ|Prepared by
ผู้ตรวจสอบ|Checked by
ผู้อนุมัติ|Approved by
วันที่ ....../....../......|Date ....../....../......
ดึงใบเสนอราคา|Pull quotation
ดึง PO มาตั้งหนี้|Bill from PO
ดึงใบเสนอราคามาตั้งหนี้|Invoice from quotation
เงินสดย่อย|Petty cash
เงินทดรองจ่าย|Employee advances
คืนเงินเข้าธนาคาร|Return to bank
ตั้ง / เติมวงเงิน|Set up / top up
เบิกเงินสดย่อย|Petty cash payment
คงเหลือในบัญชีวันนี้|Book balance today
รายงานกระทบยอดเงินสดย่อย|Petty cash reconciliation
รายงานกระทบยอดเงินทดรองจ่าย|Advance reconciliation
เงินสดที่นับได้จริง|Cash counted
ยอดยกมา|Opening balance
รับเข้า|Received
จ่ายออก|Paid out
คงเหลือตามบัญชี|Book balance
เงินสดนับได้|Counted
ผลต่าง (ขาด/เกิน)|Difference (short/over)
ยกเลิก|Cancel
ยังไม่มีรายการในช่วงนี้ เริ่มจากตั้งวงเงินสดย่อย|No entries in this period. Start by setting up the petty cash fund.
ยอดนับไม่ตรงกับบัญชี ตรวจใบเบิกที่ยังไม่ได้บันทึกก่อน ถ้าขาดหรือเกินจริงให้ลง JV ปรับปรุง|Count does not agree. Check for unrecorded vouchers; post an adjusting JV for a real shortage or overage.
เบิกเงินทดรองจ่าย|New advance
คงค้างตามใบเบิก|Outstanding per advances
บัญชี # ใน GL|Account # in GL
ผู้เบิก|Requester
วัตถุประสงค์|Purpose
ยอดเบิก|Advanced
ค่าใช้จ่าย|Expenses
คืนเงิน|Returned
คงค้าง|Outstanding
เคลียร์|Clear
ยังไม่มีการเบิก|No advances yet
รายการเคลียร์และคืนเงิน|Clearings and returns
ผู้รับเงิน|Payee
จ่ายจาก|Pay from
จ่ายเงินทดรอง|Pay advance
ค่าใช้จ่ายบัญชี|Expense account
ยอดจ่ายจริง (รวม VAT)|Amount paid (incl. VAT)
มีใบกำกับภาษี (ขอคืนภาษีซื้อ)|Has tax invoice (claim input VAT)
ดึงข้อมูล|Pull
เลือกบัญชีค่าใช้จ่าย|Choose an expense account
สวัสดีตอนเช้า|Good morning
สวัสดีตอนบ่าย|Good afternoon
สวัสดีตอนเย็น|Good evening
ผู้ใช้|Users
เข้าสู่ระบบ|Sign in
ออกจากระบบ|Sign out
ตั้งผู้ดูแลระบบคนแรก|Set up the first administrator
สร้างและเข้าสู่ระบบ|Create and sign in
ตั้งรหัสผ่านใหม่สำหรับ Easy ERP โดยเฉพาะ อย่าใช้รหัสเดียวกับอีเมลหรือธนาคาร|Choose a new password just for Easy ERP. Do not reuse your email or bank password.
ชื่อที่แสดง|Display name
ชื่อผู้ใช้|Username
รหัสผ่าน|Password
พิมพ์รหัสผ่านอีกครั้ง|Repeat password
รหัสผ่านเดิม|Current password
ชื่อผู้ใช้หรือรหัสผ่านไม่ถูกต้อง|Wrong username or password
รหัสผ่านต้องยาวอย่างน้อย # ตัวอักษร|Password must be at least # characters
รหัสผ่านสองช่องไม่ตรงกัน|The two passwords do not match
ชื่อผู้ใช้ใช้ a-z # . _ - ยาว # ถึง # ตัว|Username: a-z # . _ - and # to # characters
มีชื่อผู้ใช้นี้แล้ว|That username already exists
สิทธิ์|Role
สถานะ|Status
ผู้ดูแลระบบ|Administrator
ผู้ใช้งาน|User
ใช้งาน|Active
ปิดใช้งาน|Disabled
เพิ่มผู้ใช้|Add user
แก้ไขผู้ใช้|Edit user
เปลี่ยนรหัสผ่านของฉัน|Change my password
เปลี่ยนรหัสผ่านแล้ว|Password changed
เว้นรหัสผ่านว่างไว้ถ้าไม่ต้องการเปลี่ยน|Leave the password empty to keep it
รหัสผ่านเดิมไม่ถูกต้อง|Current password is wrong
ต้องมีผู้ดูแลระบบที่ใช้งานได้อย่างน้อย # คน|At least # active administrator is required
รายงานเบิกจ่าย|Payments report
รายงานเจ้าหนี้ แยกตามผู้ขาย / ผู้เบิก|Payables by vendor
รายงานเจ้าหนี้ แยกตามเดือน|Payables by month
รายงานเงินสดย่อย แยกตามผู้ขาย / ผู้เบิก|Petty cash by requester
รายงานเงินสดย่อย แยกตามเดือน|Petty cash by month
รายงานเงินทดรองจ่าย แยกตามผู้ขาย / ผู้เบิก|Advances by employee
รายงานเงินทดรองจ่าย แยกตามเดือน|Advances by month
ผู้ขาย / ผู้เบิก|Vendor / requester
รายงาน|Report
เดือน|Month
ภายนอก (เจ้าหนี้)|External (creditor)
ภายใน (พนักงาน)|Internal (employee)
ผู้เบิก (พนักงาน)|Requester (employee)
เลือกผู้เบิก|Choose a requester
เพิ่มพนักงาน|Add employee
เพิ่มพนักงาน (ผู้เบิก)|Add employee (requester)
เพิ่มพนักงานผู้เบิกก่อน|Add the employee first
เลือกผู้ขายในระบบ|Choose a saved vendor
จำนวนใบ|Documents
ยอดเบิก|Amount
ภาษีซื้อในยอด|Input VAT included
ตั้งหนี้|Billed
จ่าย / ลดหนี้|Paid / credited
เคลียร์ / คืน|Cleared / returned
ไม่มีรายการในช่วงนี้|Nothing in this period
ผู้ขาย / พนักงาน|Vendors / employees
กระทบยอดรายบัญชี|Account reconciliation
ตั้งค่าลูกค้า|Manage customers
ตั้งค่าผู้ขาย|Manage vendors
ตั้งค่าพนักงาน|Manage employees
ตั้งค่าพนักงานผู้เบิกก่อน ที่ ตั้งค่า → ผู้ขาย / พนักงาน|Add the employee first under Settings → Vendors / employees
ผู้ขอซื้อ (พนักงาน)|Requester (employee)
เลือกผู้ขอซื้อ|Choose a requester
ยอดคงเหลือตาม GL|Balance in GL
ระบุคู่ค้าได้|With a party
ไม่ระบุคู่ค้า|No party
คู่ค้า|Party
พนักงาน|Employee
รายการที่ไม่ระบุคู่ค้า|Entries with no party
ยังไม่มีรายการบัญชี|No entries yet
คู่ค้า: *|Party: *
(ถูกลบ)|(deleted)
กู้คืนจากไฟล์สำรอง|Restore from backup file
กู้คืน|Restore
กู้คืนเป็นบริษัทใหม่|Restore as a new company
เงินเดือน|Payroll
ทำเงินเดือน|Run payroll
ภ.ง.ด.1 / ประกันสังคม|PND1 / Social security
ตั้งเงินเดือน|Set salary
ลงบัญชีเงินเดือน|Post payroll
พิมพ์สลิปเงินเดือน|Print payslips
ยกเลิกเงินเดือนเดือนนี้|Cancel this month's payroll
ข้อมูลเงินเดือนพนักงาน|Employee salaries
โบนัส/เงินพิเศษ|Bonus / extra
ภาษีหัก|Tax withheld
รับสุทธิ|Net pay
หมายเหตุประกอบงบ|Notes to FS
หมายเหตุประกอบงบการเงิน|Notes to financial statements
เปรียบเทียบปีก่อน|Compare with last year
งบกระแสเงินสด (วิธีทางอ้อม)|Cash flow statement (indirect)
กิจกรรมดำเนินงาน|Operating activities
กิจกรรมลงทุน|Investing activities
กิจกรรมจัดหาเงิน|Financing activities
เงินสดต้นงวด|Cash at beginning
เงินสดปลายงวด|Cash at end
ทะเบียนเช็ค|Cheque register
เงินมัดจำ|Deposits
ภาษีนิติบุคคล|Corporate tax
เพิ่มหนี้|Debit note
รับมัดจำ|Receive deposit
จ่ายมัดจำ|Pay deposit
บันทึกเช็ค|Add cheque
แผนก / โครงการ|Department / Project
แยกแผนก/โครงการ|By department/project
กำไรขาดทุนแยกแผนก / โครงการ|P&L by department / project
เพิ่มแผนก / โครงการ|Add department / project
ไม่ระบุ|Unassigned
แผนก|Department
โครงการ|Project
ดูรายการของ|Show entries of
ยังไม่จับคู่เอกสาร|Unmatched
ครบกำหนด *|Due *
บรรทัด ↳ คือเอกสารที่ยังค้าง ณ วันที่ * รวมกันเท่ากับยอดคงเหลือของคู่ค้า เดบิต เครดิตของเอกสารเป็นยอดสะสมถึงวันนั้น|Lines marked ↳ are documents still open as of *. They add up to each party's balance. Document debit and credit are cumulative to that date.
*: *|*: *`;
  const MON = 'ม.ค. ก.พ. มี.ค. เม.ย. พ.ค. มิ.ย. ก.ค. ส.ค. ก.ย. ต.ค. พ.ย. ธ.ค.'.split(' '), EM = 'Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec'.split(' ');
  const M = '(?:' + MON.map(m => m.replace(/\./g, '\\.')).join('|') + ')';
  const TOK = new RegExp(`\\b[A-Z]{2}\\d{4}-\\d{4}\\b|(?<![.\\d])\\d{1,2} ${M} \\d{4}|${M} \\d{4}|-?\\d[\\d,]*(?:\\.\\d+)?`, 'g');
  const date = t => t.replace(new RegExp(M), m => EM[MON.indexOf(m)]).replace(/\d{4}$/, y => y - 543);
  const norm = s => { const v = { '#': [], '@': [] }; const k = s.replace(TOK, t => { const c = new RegExp(M + ' \\d{4}$').test(t) ? '@' : '#'; v[c].push(c === '@' ? date(t) : t); return c }); return [k, v] };
  const map = new Map(), rules = [];
  for (const line of D.split('\n')) { const [th, en] = line.split('|'); if (th.includes('*')) rules.push([new RegExp('^' + norm(th)[0].split('*').map(p => p.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('(.+?)') + '$'), en]); else map.set(norm(th)[0], en) }
  const fill = (en, v) => { const i = { '#': 0, '@': 0 }; return en.replace(/[#@]/g, c => v[c][i[c]] === undefined ? c : v[c][i[c]++]) };
  function tr(s) {
    const t = s.replace(/\s+/g, ' ').trim(); if (!/[\u0E00-\u0E7F]/.test(t)) return s;
    const lead = s.match(/^\s*/)[0], tail = s.match(/\s*$/)[0], wrap = x => lead + x + tail, [k, v] = norm(t);
    if (map.has(k)) return wrap(fill(map.get(k), v));
    if (/^@$/.test(k)) return wrap(v['@'][0]);
    let m = /^(\d{4}) (.+)$/.exec(t); if (m && map.has(m[2])) return wrap(`${m[1]} ${map.get(m[2])}`);
    for (const [re, en] of rules) { m = re.exec(k); if (m) { let n = 1; return wrap(fill(en.replace(/\*/g, () => tr(fill(m[n++], v))), v)) } }
    return s;
  }
  let lang = 'th'; try { lang = localStorage.getItem('lang') === 'en' ? 'en' : 'th' } catch {}
  const orig = new WeakMap(), ATTR = ['placeholder', 'aria-label', 'alt'];
  const skip = e => !e || e.closest('.paper,textarea,script,style,#langbtn');
  function text(n) { if (skip(n.parentElement)) return; let o = orig.get(n); if (!o || (n.nodeValue !== o[1] && n.nodeValue !== o[0])) orig.set(n, o = [n.nodeValue, tr(n.nodeValue)]); const want = lang === 'en' ? o[1] : o[0]; if (n.nodeValue !== want) n.nodeValue = want }
  function attrs(e) { if (skip(e)) return; let o = orig.get(e); if (!o) orig.set(e, o = {}); for (const a of ATTR) { const v = e.getAttribute(a); if (v === null) continue; if (!o[a] || (v !== o[a][0] && v !== o[a][1])) o[a] = [v, tr(v)]; const want = lang === 'en' ? o[a][1] : o[a][0]; if (v !== want) e.setAttribute(a, want) } }
  function walk(root) {
    if (root.nodeType === 3) return text(root); if (root.nodeType !== 1) return; attrs(root); root.querySelectorAll('[placeholder],[aria-label],[alt]').forEach(attrs);
    const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT); let n; while (n = w.nextNode()) text(n);
  }
  let watching = false;
  const apply = () => { document.documentElement.lang = lang; const b = document.getElementById('langbtn'); b.textContent = lang === 'en' ? 'ไทย' : 'EN'; b.setAttribute('aria-label', lang === 'en' ? 'เปลี่ยนเป็นภาษาไทย' : 'Switch to English'); walk(document.body) };
  function watch() {
    if (watching) return; watching = true;
    new MutationObserver(ms => { if (lang !== 'en') return; for (const m of ms) if (m.type === 'childList') m.addedNodes.forEach(walk); else if (m.type === 'characterData') text(m.target); else attrs(m.target) }).observe(document.body, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ATTR });
  }
  document.addEventListener('click', e => { if (!e.target.closest('#langbtn')) return; lang = lang === 'en' ? 'th' : 'en'; try { localStorage.setItem('lang', lang) } catch {} apply() });
  watch(); apply();
  return { tr: s => lang === 'en' && typeof s === 'string' ? tr(s) : s, get: () => lang };
})();
