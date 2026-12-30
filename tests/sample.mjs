// Invented purchases. Nothing here is real.
const usd = (v) => (v < 0 ? '-' : '') + '$' + Math.abs(v).toFixed(2);
const PRODUCTS = [[101, 'Sample milk', 'Dairy & eggs', 5], [102, 'Sample berries', 'Produce', 6], [103, 'Sample rice', 'Pantry', 18], [104, 'Sample jacket', 'Clothing & shoes', 30], [105, 'Sample soap', 'Household', 12]];
const items = [['Receipt ID', 'Date', 'Location', 'Type', 'Item #', 'Receipt name', 'Qty', 'Amount', 'Discount', 'Net', 'Unit price', 'Item', 'Category', 'Month', '2% Reward', 'Channel']];
const receipts = [['Receipt ID', 'Date', 'Time', 'Location', 'Type', 'Subtotal', 'Tax and fees', 'Total', 'Items total', 'Check', 'Paid with', 'Receipt file']];
for (let m = 1; m <= 6; m++) for (const d of ['05', '20']) {
  const date = `2020-0${m}-${d}`, id = `${date}-1200-W`; let sub = 0;
  PRODUCTS.forEach(([no, name, cat, price], i) => { if ((m + i + (d === '20')) % 2 && i) return; const p = price + (i === 1 ? m : 0), off = i === 4 && m % 2 ? 3 : 0; sub += p - off;
    items.push([id, date, 'Sampleville', 'Warehouse', String(no), name.toUpperCase(), '1', usd(p), usd(off), usd(p - off), usd(p), name, cat, date.slice(0, 7), usd((p - off) * 0.02), 'Warehouse']); });
  receipts.push([id, date, '12:00', 'Sampleville', 'Warehouse', usd(sub), usd(1), usd(sub + 1), usd(sub), 'OK', 'Costco Visa', m === 6 ? 'https://drive.google.com/file/d/FAKE_FILE_ID/view' : '']);
}
items.push(['2020-06-21-0900-G', '2020-06-21', 'Sampleville', 'Gas', 'GAS-R', 'REGULAR', '10', '$40.00', '$0.00', '$40.00', '$4.00', 'Gas, regular', 'Gas', '2020-06', '$0.00', 'Gas']);
receipts.push(['2020-06-21-0900-G', '2020-06-21', '09:00', 'Sampleville', 'Gas', '$40.00', '$0.00', '$40.00', '$40.00', 'OK', 'Costco Visa', '']);
export const tabs = {
  Items: items, Receipts: receipts,
  'Price watch': [['Unit price above ($)', '25'], ['Days since purchase, up to', '30'], ['', ''], ['Date', 'Receipt ID', 'Type', 'Item #', 'Item', 'Qty', 'Unit price', 'Claim by'], ['2020-06-20', '2020-06-20-1200-W', 'Warehouse', '104', 'Sample jacket', '1', '$30.00', '2020-07-20']],
  'Price checks': [['Checked on', 'Receipt ID', 'Item #', 'Item', 'Unit price paid', 'Current price', 'Refund', 'Claim by', 'Result'], ['2020-06-22', '2020-06-20-1200-W', '104', 'Sample jacket', '30', '30', '0', '2020-07-20', 'No change']],
  Rewards: [['Reward rate', '2.0%'], ['Yearly maximum', '$1,250'], ['Extra yearly fee for Executive', '$65'], ['', ''], ['Checked on', 'Earned since', "Costco's figure", 'From receipts', 'Difference', 'Costco last updated'], ['2020-06-22', '2020-01-01', '$9.00', '$8.00', '$1.00', '2020-06-21']],
  'Card rates': [['Purchase', 'Rate', 'Yearly limit', 'Rate after limit'], ['Gas', '5.0%', '$7,000', '1.0%'], ['Costco Travel', '3.0%'], ['Other Costco', '2.0%']],
};
