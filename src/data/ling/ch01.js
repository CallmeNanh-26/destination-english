// Linguistics terms – Chapter 1: Applied linguistics and teaching Chinese.
// Terms, Chinese renderings, definitions and page numbers come from the learner's own glossary;
// English definitions and example sentences are written for this app.
const t = (w, vi, zh, zhDef, viDef, page, en, ex, extra = {}) => ({
  w, pos: 'term', ipa: '', g: 'term', vi, zh, zhDef, viDef, page, en, cmp: '', fam: [], syn: [], ant: [], col: [], ex: [ex], ...extra,
});

const AL = 'Applied Linguistics = dùng ngôn ngữ học để giải quyết vấn đề thực tế (dạy học, dịch…) · Pure Linguistics = nghiên cứu bản thân ngôn ngữ';
const METHOD = 'Grammar-Translation = giảng ngữ pháp + dịch · Direct Method = chỉ dùng ngôn ngữ đích, không dùng tiếng mẹ đẻ · Audio-lingual = luyện mẫu câu lặp lại (hành vi chủ nghĩa + cấu trúc)';
const SCHOOL = 'Historical Comparative = so sánh lịch sử để tìm quan hệ họ hàng ngôn ngữ · Structuralism = ngôn ngữ là hệ thống quan hệ · American Descriptive = nhánh cấu trúc ở Mỹ, miêu tả khách quan hình thức';
const ORG = 'CAL = trung tâm nghiên cứu ở Washington (1959) · AILA = hiệp hội quốc tế có nhiều ủy ban chuyên môn';

const vocab = [
  t('Applied Linguistics', 'Ngôn ngữ học ứng dụng', '应用语言学', '将语言学知识应用于解决其他领域问题的学科',
    'vận dụng tri thức ngôn ngữ học để giải quyết vấn đề trong các lĩnh vực khác', '1, 6',
    'the field that uses knowledge about language to solve real-world problems in other areas, such as language teaching',
    'Applied linguistics draws on linguistic theory to improve the way languages are taught.',
    { cmp: AL, ant: ['Pure Linguistics'], col: ['a branch of applied linguistics', 'research in applied linguistics'] }),
  t('Pure Linguistics', 'Ngôn ngữ học thuần túy', '纯粹语言学', '以语言本身为研究对象的语言学',
    'nghiên cứu bản thân ngôn ngữ', '1',
    'the study of language itself, for its own sake, without a practical goal',
    'Pure linguistics asks what language is, while applied linguistics asks how that knowledge can be used.',
    { cmp: AL, ant: ['Applied Linguistics'] }),
  t('English as a Second Language (ESL)', 'Tiếng Anh như ngôn ngữ thứ hai', '英语作为第二语言', '把英语教给母语非英语者的教学',
    'dạy tiếng Anh cho người có tiếng mẹ đẻ khác', '10 (chú thích)',
    'the teaching of English to people whose first language is not English',
    'The rise of ESL teaching after the war helped applied linguistics grow as a field.',
    { col: ['ESL teacher', 'ESL learners'] }),
  t('American Descriptive Linguistics', 'Ngôn ngữ học miêu tả Mỹ', '美国描写语言学', '美国结构主义学派，强调客观描写语言的形式',
    'trường phái cấu trúc, chú trọng miêu tả khách quan hình thức ngôn ngữ', '16–17',
    'the American school of structuralism that describes the forms of a language objectively, as they are actually used',
    'American descriptive linguistics recorded and analysed the forms of Native American languages objectively.',
    { cmp: SCHOOL, fam: ['Structuralism'] }),
  t('Historical Comparative Linguistics', 'Ngôn ngữ học so sánh lịch sử', '历史比较语言学', '通过比较不同语言的历史演变来研究语言亲缘关系',
    'nghiên cứu quan hệ họ hàng ngôn ngữ qua so sánh diễn biến lịch sử', '16',
    'the study of how languages are related by comparing how they have changed over time',
    'Historical comparative linguistics showed that English and Hindi belong to the same language family.',
    { cmp: SCHOOL }),
  t('Structuralism', 'Ngôn ngữ học cấu trúc (chủ nghĩa cấu trúc)', '结构主义语言学', '把语言看作由相互关联的成分构成的系统，重视结构关系',
    'xem ngôn ngữ là hệ thống các thành phần có quan hệ với nhau', '16–18',
    'the view that a language is a system of related parts, so the relations between the parts matter most',
    'Structuralism treats a language as a system in which every unit is defined by its relations to other units.',
    { cmp: SCHOOL, fam: ['structural (adj)', 'structuralist (n)'] }),
  t('Grammar-Translation Method', 'Phương pháp ngữ pháp – dịch', '语法翻译法', '通过讲解语法和翻译来教外语的方法',
    'dạy ngoại ngữ bằng giảng ngữ pháp và dịch', '14',
    'a way of teaching a foreign language by explaining grammar rules and translating sentences and texts',
    'Under the Grammar-Translation Method, students could analyse sentences but often could not hold a conversation.',
    { cmp: METHOD }),
  t('Direct Method', 'Phương pháp trực tiếp', '直接法', '不借助母语，直接用目标语进行教学的方法',
    'dạy hoàn toàn bằng ngôn ngữ đích, không dùng tiếng mẹ đẻ', '14',
    'a way of teaching only in the target language, without using the learners’ mother tongue',
    'In a Direct Method class, the teacher points to objects and names them in the target language.',
    { cmp: METHOD }),
  t('Audio-lingual Method', 'Phương pháp nghe – nói', '听说法', '通过反复操练句型，培养听说能力的方法，基于行为主义和结构主义',
    'luyện tập mẫu câu lặp đi lặp lại, dựa trên chủ nghĩa hành vi và cấu trúc', '15',
    'a way of building listening and speaking skills through repeated sentence-pattern drills, based on behaviourism and structuralism',
    'The Audio-lingual Method relies on drills, so learners repeat a pattern until it becomes a habit.',
    { cmp: METHOD, col: ['pattern drills'] }),
  t('Center for Applied Linguistics (CAL)', 'Trung tâm Ngôn ngữ học ứng dụng', '应用语言学中心', '1959 年在美国华盛顿成立的应用语言学研究机构',
    'cơ quan nghiên cứu ngôn ngữ học ứng dụng thành lập năm 1959 tại Washington', '16',
    'a research centre for applied linguistics founded in Washington, USA, in 1959',
    'The Center for Applied Linguistics was set up in Washington in 1959.',
    { cmp: ORG }),
  t('AILA (International Association of Applied Linguistics)', 'Hiệp hội Ngôn ngữ học ứng dụng quốc tế', '国际应用语言学协会', '国际性学术组织，下设各科学委员会',
    'tổ chức học thuật quốc tế có nhiều ủy ban chuyên môn', '8, 18',
    'an international academic association for applied linguistics, organised into scientific commissions',
    'AILA brings together applied linguists from many countries through its scientific commissions.',
    { cmp: ORG }),
];

const exercises = [
  {
    title: 'A. Nối thuật ngữ tiếng Anh với tên tiếng Trung trong sách',
    items: [
      { t: 'match', pairs: [['Applied Linguistics', '应用语言学'], ['Pure Linguistics', '纯粹语言学'], ['Structuralism', '结构主义语言学'], ['Historical Comparative Linguistics', '历史比较语言学'], ['American Descriptive Linguistics', '美国描写语言学'], ['Grammar-Translation Method', '语法翻译法'], ['Direct Method', '直接法'], ['Audio-lingual Method', '听说法']] },
    ],
  },
  {
    title: 'B. Chọn thuật ngữ đúng',
    items: [
      { t: 'mcq', q: 'Teaching only in the target language, never using the mother tongue, is the…', o: ['Grammar-Translation Method', 'Direct Method', 'Audio-lingual Method', 'Structuralism'], a: 1 },
      { t: 'mcq', q: 'Which method is based on behaviourism and structuralism and uses pattern drills?', o: ['Direct Method', 'Grammar-Translation Method', 'Audio-lingual Method', 'ESL'], a: 2 },
      { t: 'mcq', q: 'A field that studies language for its own sake is…', o: ['Applied Linguistics', 'Pure Linguistics', 'ESL', 'AILA'], a: 1 },
      { t: 'mcq', q: 'Comparing how languages changed over time to find their family relations is…', o: ['Historical Comparative Linguistics', 'American Descriptive Linguistics', 'Structuralism', 'Applied Linguistics'], a: 0 },
      { t: 'mcq', q: 'The research centre founded in Washington in 1959 is…', o: ['AILA', 'ESL', 'CAL', 'LAD'], a: 2 },
      { t: 'mcq', q: '“语法翻译法” in English is…', o: ['Direct Method', 'Grammar-Translation Method', 'Audio-lingual Method', 'Pure Linguistics'], a: 1 },
    ],
  },
  {
    title: 'C. Điền thuật ngữ còn thiếu (viết tiếng Anh)',
    items: [
      { t: 'gap', q: '___ sees a language as a system of related parts.', a: ['Structuralism'] },
      { t: 'gap', q: 'The international association of applied linguistics is called ___.', a: ['AILA'] },
      { t: 'gap', q: 'Teaching English to people whose first language is not English is called ___.', a: ['ESL', 'English as a Second Language'] },
      { t: 'gap', q: 'Using linguistic knowledge to solve problems in other fields is ___ Linguistics.', a: ['Applied'] },
      { t: 'gap', q: 'The ___ Method teaches a language by explaining grammar and translating texts.', a: ['Grammar-Translation', 'Grammar Translation'] },
    ],
  },
  {
    title: 'D. Dịch sang tiếng Anh (AI chấm)',
    items: [
      { t: 'tr', vi: 'Ngôn ngữ học ứng dụng vận dụng tri thức ngôn ngữ học để giải quyết các vấn đề thực tế.', ref: 'Applied linguistics uses linguistic knowledge to solve practical problems.', focus: 'Applied Linguistics' },
      { t: 'tr', vi: 'Phương pháp trực tiếp không dùng tiếng mẹ đẻ của người học.', ref: 'The Direct Method does not use the learners’ mother tongue.', focus: 'Direct Method, mother tongue' },
      { t: 'tr', vi: 'Phương pháp nghe – nói dựa trên chủ nghĩa hành vi và ngôn ngữ học cấu trúc.', ref: 'The Audio-lingual Method is based on behaviourism and structuralism.', focus: 'Audio-lingual Method, be based on' },
      { t: 'tr', vi: 'Ngôn ngữ học cấu trúc xem ngôn ngữ là một hệ thống các thành phần có quan hệ với nhau.', ref: 'Structuralism sees language as a system of interrelated parts.', focus: 'Structuralism, a system of' },
    ],
  },
];

export default {
  id: 'ling-c01',
  title: 'Chapter 1 · Applied linguistics and teaching Chinese',
  titleVi: 'Chương 1: Ngôn ngữ học ứng dụng và dạy tiếng Hán',
  vocab,
  exercises,
};
