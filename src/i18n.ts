export type Lang = 'vi' | 'en'
const n = (l: string) => (x: number) => x.toLocaleString(l)
const p = (l: string) => (x: number) => x.toLocaleString(l, { style: 'percent', maximumFractionDigits: 1 })
const vi = {
  switch: 'English', switchTo: 'en' as Lang, n: n('vi'), p: p('vi'), title: 'Bài kiểm tra có lộ đề?', lead: 'Khi dòng test đã nằm trong dữ liệu train, điểm số cao hơn năng lực thật. Đặt hai tệp cạnh nhau để tìm những dòng đó.',
  train: 'Train', test: 'Test', open: 'Mở tệp', drop: 'CSV, JSON, JSONL hoặc TXT', rows: (x: string) => `${x} dòng`, sample: 'Dùng bộ mẫu',
  clean: 'Không thấy dòng nào bị lộ', leaks: (a: string, b: string) => `${a} dòng test bị lộ, ${b}`, working: 'Đang so từng dòng',
  text: 'Cột văn bản', label: 'Cột nhãn', group: 'Cột nguồn', none: 'Không có', least: 'Coi là gần giống khi trùng từ',
  why: { exact: 'Giống hệt', near: 'Gần giống', group: 'Cùng nguồn' }, whyHint: { exact: 'Chỉ khác chữ hoa, dấu câu hoặc khoảng trắng.', near: 'Dùng chung phần lớn từ với một dòng train.', group: 'Cùng khách hàng, phiên hoặc tài liệu ở cả hai phía.' },
  groupRow: (a: string, b: string) => `${a} dòng train, ${b} dòng test`, more: 'Xem thêm', differ: 'khác nhãn', shares: (x: string) => `trùng ${x}`,
  effect: 'Lộ đề làm điểm đổi bao nhiêu?', effectHint: 'Một bộ phân loại nhỏ vừa học từ tệp train của bạn, ngay trên trang này. Mô hình lớn có thể nhớ nhiều hơn.', whole: 'Cả tập test', cleaned: 'Bỏ dòng bị lộ', leaked: 'Chỉ dòng bị lộ', noEffect: 'Cần cột nhãn để đo phần này.',
  also: 'Việc khác nên xem', repTrain: (x: string) => `${x} dòng lặp lại trong train`, repTest: (x: string) => `${x} dòng lặp lại trong test`, unsure: (x: string) => `${x} câu trong train có nhiều nhãn`, nothing: 'Không có gì thêm.',
  save: 'Tải tập test sạch', report: 'Tải danh sách bị lộ', private: 'Dữ liệu được so ngay trong trình duyệt và không gửi đi đâu.', problem: 'Không đọc được tệp này. Dùng CSV, JSON, JSONL hoặc TXT dưới 60 MB.', code: 'Mã nguồn và kết quả đo',
}
const en: typeof vi = {
  switch: 'Tiếng Việt', switchTo: 'vi', n: n('en'), p: p('en'), title: 'Has the test leaked?', lead: 'When test rows already sit in the training data, scores look better than the model is. Put both files side by side to find those rows.',
  train: 'Train', test: 'Test', open: 'Open file', drop: 'CSV, JSON, JSONL or TXT', rows: (x) => `${x} rows`, sample: 'Use the sample set',
  clean: 'No leaked rows found', leaks: (a, b) => `${a} test rows leaked, ${b}`, working: 'Comparing every row',
  text: 'Text column', label: 'Label column', group: 'Source column', none: 'None', least: 'Nearly equal means sharing',
  why: { exact: 'Equal', near: 'Nearly equal', group: 'Same source' }, whyHint: { exact: 'Only case, punctuation or spacing differs.', near: 'Shares most of its words with a training row.', group: 'The same customer, session or document on both sides.' },
  groupRow: (a, b) => `${a} training rows, ${b} test rows`, more: 'Show more', differ: 'other label', shares: (x) => `${x} shared`,
  effect: 'How much does it change the score?', effectHint: 'A small classifier just learned from your training file, on this page. Larger models may memorise more.', whole: 'Whole test set', cleaned: 'Without leaked rows', leaked: 'Leaked rows only', noEffect: 'This needs a label column.',
  also: 'Also worth a look', repTrain: (x) => `${x} repeated rows in train`, repTest: (x) => `${x} repeated rows in test`, unsure: (x) => `${x} training texts with several labels`, nothing: 'Nothing else.',
  save: 'Download clean test set', report: 'Download leaked rows', private: 'Data is compared in your browser and sent nowhere.', problem: 'This file could not be read. Use CSV, JSON, JSONL or TXT below 60 MB.', code: 'Source code and measurements',
}
export const texts = { vi, en }
