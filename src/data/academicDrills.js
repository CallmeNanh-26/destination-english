// Extra practice for the 7-Day Sprint, written for this app around the ten definitions.
// phrases: key chunks copied from the definition · context: situations → which term? · usage: one blank to fill with the term
// swaps: [sentence index, right word, wrong word] for "find the changed word" · apply: Vietnamese sentences to translate.
export const ACADEMIC_DRILLS = {
  abstract: {
    phrases: [['a short summary of the main points', 'một bản tóm tắt ngắn các ý chính'], ['an academic text', 'một văn bản học thuật'], ['a clear idea of the content', 'hiểu rõ về nội dung'], ['a brief overview', 'cái nhìn tổng quan ngắn gọn'], ['a journal article', 'một bài báo khoa học']],
    context: ['You have finished your paper. Now you write 150 words at the top so readers can see the main points quickly.', 'Before reading a 20-page journal article, Lan reads one short paragraph to decide if it is useful.', 'Which part of a paper do writers usually write last, although it appears first?'],
    usage: [['The ___ of the article told me its main findings in one paragraph.', ['abstract']], ['Write the ___ after you have completed the whole paper.', ['abstract']]],
    swaps: [[0, 'after', 'before'], [0, 'short', 'detailed'], [1, 'brief', 'complete']],
    apply: [['Hãy viết phần tóm tắt sau khi bạn đã hoàn thành bài báo.', 'Write the abstract after you have completed the paper.'], ['Phần tóm tắt cho người đọc cái nhìn tổng quan ngắn gọn về nghiên cứu.', 'The abstract gives readers a brief overview of the study.']],
  },
  cite: {
    phrases: [['refer to the source of an idea', 'dẫn đến nguồn của một ý tưởng'], ['used in academic work', 'được dùng trong công trình học thuật'], ['an in-text reference to an author', 'trích dẫn tên tác giả ngay trong bài'], ['a bibliography or footnote', 'danh mục tham khảo hoặc chú thích cuối trang'], ['a verbal reference', 'lời dẫn nguồn bằng lời nói']],
    context: ['In your essay you write “(Nguyen, 2021)” after an idea that you took from her book.', 'During her talk, the speaker says, “This idea comes from Chomsky.” What is she doing to her source?', 'You use somebody’s idea in one sentence and name the author right there. Which action is this?'],
    usage: [['You must ___ every author whose ideas you use.', ['cite']], ['In her lecture yesterday, she ___ three recent studies.', ['cited']]],
    swaps: [[0, 'source', 'title'], [0, 'refer', 'object'], [1, 'verbal', 'written']],
    apply: [['Bạn phải trích dẫn nguồn của mọi ý tưởng mà bạn sử dụng.', 'You must cite the source of every idea you use.'], ['Trong bài giảng, giáo sư đã dẫn nguồn hai nghiên cứu gần đây.', 'In the lecture, the professor cited two recent studies.']],
  },
  'evaluative-writing': {
    phrases: [['presents a balanced argument', 'trình bày một lập luận cân bằng'], ['taking into consideration all aspects of a topic', 'xem xét mọi khía cạnh của một chủ đề'], ['drawing a conclusion', 'rút ra kết luận'], ['based on the ideas presented', 'dựa trên những ý đã trình bày'], ['also known as analytical writing', 'còn được gọi là lối viết phân tích']],
    context: ['Your essay weighs the advantages and disadvantages of online learning, then reaches a conclusion.', 'The task says: “To what extent is this theory useful? Discuss both sides and give a judgement.”', 'Which kind of writing is also called analytical writing?'],
    usage: [['Weighing both sides before drawing a conclusion is typical of ___ writing.', ['evaluative', 'analytical']], ['“Discuss the strengths and weaknesses” is a task for ___ writing.', ['evaluative', 'analytical']]],
    swaps: [[0, 'balanced', 'one-sided'], [0, 'all', 'few'], [1, 'analytical', 'descriptive']],
    apply: [['Lối viết đánh giá trình bày một lập luận cân bằng.', 'Evaluative writing presents a balanced argument.'], ['Sau khi xem xét mọi khía cạnh, tác giả rút ra kết luận.', 'After taking all aspects into consideration, the writer draws a conclusion.']],
  },
  'descriptive-writing': {
    phrases: [['a clear and detailed impression', 'một hình dung rõ ràng và chi tiết'], ['what something is like', 'một thứ gì đó như thế nào'], ['how something works', 'một thứ hoạt động ra sao'], ['what has been said or done', 'những gì đã được nói hoặc làm']],
    context: ['You explain what the classroom looked like and how many students took part, without giving your opinion.', 'The paragraph tells you step by step how a machine works. It makes no judgement.', 'A report says only what was said and done in the meeting.'],
    usage: [['A paragraph that only tells us what something is like is ___ writing.', ['descriptive']], ['Too much ___ writing and no analysis will lower your mark.', ['descriptive']]],
    swaps: [[0, 'clear', 'critical'], [0, 'detailed', 'general'], [0, 'works', 'fails']],
    apply: [['Lối viết miêu tả cho biết một thứ hoạt động như thế nào.', 'Descriptive writing shows how something works.'], ['Bài của bạn miêu tả rất rõ nhưng thiếu phân tích.', 'Your essay is clearly descriptive, but it lacks analysis.']],
  },
  'extended-writing': {
    phrases: [['in the context of university study', 'trong bối cảnh học đại học'], ['a means through which', 'một phương tiện mà qua đó'], ['express views', 'bày tỏ quan điểm'], ['display knowledge', 'thể hiện kiến thức'], ['refute or support existing theories', 'bác bỏ hoặc ủng hộ các lý thuyết hiện có'], ['in considerable detail', 'một cách khá chi tiết']],
    context: ['Your course replaces short answers with long essays, so students can show their knowledge in considerable detail.', 'Which general term covers essays and other long pieces that university students write to argue with evidence?', 'It is a means for students to express views and to refute or support theories, whatever the assignment is called.'],
    usage: [['Short quizzes test facts, but ___ writing lets students argue with evidence at length.', ['extended']], ['Essays, reports and other long assignments are all pieces of ___ writing.', ['extended']]],
    swaps: [[0, 'refute', 'repeat'], [0, 'evidence', 'opinions'], [0, 'existing', 'future']],
    apply: [['Sinh viên cần dùng bằng chứng để bác bỏ hoặc ủng hộ một lý thuyết.', 'Students need to use evidence to refute or support a theory.'], ['Bài viết dài cho phép sinh viên thể hiện kiến thức một cách chi tiết.', 'Extended writing allows students to display their knowledge in detail.']],
  },
  dissertation: {
    phrases: [['a detailed, formal piece of writing', 'một bài viết chi tiết, trang trọng'], ['on a specific subject', 'về một chủ đề cụ thể'], ['normally submitted', 'thường được nộp'], ['gaining a university degree', 'lấy bằng đại học']],
    context: ['In his final year, Minh submits a 12,000-word study so that he can get his degree.', 'It is long, formal, about one specific subject, and you need it to graduate.', 'Which piece of writing do students normally submit in order to gain a university degree?'],
    usage: [['She submitted her ___ in May and received her degree in July.', ['dissertation']], ['He wrote a 12,000-word ___ to complete his degree.', ['dissertation']]],
    swaps: [[0, 'formal', 'informal'], [0, 'specific', 'general'], [0, 'degree', 'library']],
    apply: [['Cô ấy phải nộp luận văn để lấy bằng đại học.', 'She has to submit a dissertation to gain her university degree.'], ['Luận văn là một bài viết chi tiết và trang trọng về một chủ đề cụ thể.', 'A dissertation is a detailed, formal piece of writing on a specific subject.']],
  },
  paraphrase: {
    phrases: [['a rewritten version', 'một phiên bản được viết lại'], ["a writer's or speaker's idea", 'ý tưởng của người viết hoặc người nói'], ['relating to a specific point', 'liên quan đến một luận điểm cụ thể'], ['with an acknowledgement of the source', 'có ghi nhận nguồn']],
    context: ['You write an author’s idea again in your own words and add the author’s name.', 'Instead of quoting a sentence directly, you rewrite it and acknowledge the source.', 'Your teacher says: “Same idea, different words, and do not forget the source!”'],
    usage: [['Do not copy the sentence; ___ it in your own words and name the source.', ['paraphrase']], ['A good ___ keeps the idea but changes the words.', ['paraphrase']]],
    swaps: [[0, 'rewritten', 'copied'], [0, 'specific', 'vague'], [0, 'acknowledgement', 'absence']],
    apply: [['Hãy diễn đạt lại ý này bằng lời của bạn và ghi nguồn.', 'Paraphrase this idea in your own words and acknowledge the source.'], ['Một bản diễn đạt lại tốt giữ nguyên ý nhưng thay đổi từ ngữ.', 'A good paraphrase keeps the idea but changes the words.']],
  },
  plagiarism: {
    phrases: [["another writer's material", 'tài liệu của một tác giả khác'], ['claiming it as your own', 'nhận nó là của mình'], ['long chunks of text', 'những đoạn văn dài'], ['short lines or phrases', 'những dòng hoặc cụm từ ngắn'], ['unacceptable in academic writing', 'không thể chấp nhận trong viết học thuật'], ['clearly acknowledged', 'được ghi nhận rõ ràng']],
    context: ['Nam copies two paragraphs from a website and hands them in as his own work.', 'A student uses a phrase from a book but does not say where it comes from.', 'The university cancelled her result because she claimed another writer’s text as her own.'],
    usage: [['Copying a text and claiming it as your own is ___.', ['plagiarism']], ['The software checks essays for ___, so never copy without naming the source.', ['plagiarism']]],
    swaps: [[0, 'own', 'source'], [1, 'unacceptable', 'common'], [2, 'acknowledged', 'hidden']],
    apply: [['Đạo văn là điều không thể chấp nhận trong viết học thuật.', 'Plagiarism is unacceptable in academic writing.'], ['Sao chép dù chỉ một cụm từ ngắn mà không ghi nguồn cũng là đạo văn.', 'Copying even a short phrase without acknowledging the source is plagiarism.']],
  },
  referencing: {
    phrases: [['acknowledging the quotations of other writers', 'ghi nhận trích dẫn của các tác giả khác'], ['academically acceptable', 'được chấp nhận về mặt học thuật'], ['acknowledgement within the text', 'ghi nhận nguồn ngay trong bài'], ['a full bibliographical reference at the end', 'mục tài liệu tham khảo đầy đủ ở cuối bài'], ['the location of the institution', 'địa điểm của cơ sở đào tạo'], ['the disciplines within that institution', 'các ngành học trong cơ sở đó']],
    context: ['Your department asks everyone to follow APA rules, both in the text and in the list at the end.', 'APA, MLA and Chicago are different systems for doing this.', 'It is the whole system of acknowledging sources, not just naming one author in one sentence.'],
    usage: [['APA is one of the most common ___ systems.', ['referencing']], ['Good ___ needs notes in the text and a full list at the end.', ['referencing']]],
    swaps: [[0, 'acceptable', 'optional'], [1, 'full', 'short'], [2, 'different', 'identical'], [3, 'location', 'size']],
    apply: [['Có nhiều hệ thống trích dẫn tài liệu khác nhau.', 'There are a number of different referencing systems.'], ['Hệ thống được dùng có thể phụ thuộc vào ngành học.', 'The system used may depend on the discipline.']],
  },
  tutorial: {
    phrases: [['a private meeting', 'một buổi gặp riêng'], ['between a student and a tutor', 'giữa một sinh viên và một người hướng dẫn'], ['who has been assigned', 'người đã được phân công'], ['help and support', 'sự giúp đỡ và hỗ trợ']],
    context: ['Every second week Hoa meets her tutor alone for 30 minutes to talk about her essay.', 'It is not a lecture: only you and the teacher who was assigned to support you.', 'You email your tutor to book a private meeting about your research question.'],
    usage: [['I discussed my essay plan with my tutor in a private ___.', ['tutorial']], ['A lecture is for a hundred students, but a ___ is usually for one.', ['tutorial']]],
    swaps: [[0, 'private', 'public'], [0, 'assigned', 'forbidden'], [0, 'support', 'homework']],
    apply: [['Tôi có buổi gặp riêng với người hướng dẫn vào thứ Hai.', 'I have a tutorial with my tutor on Monday.'], ['Người hướng dẫn được phân công để giúp đỡ và hỗ trợ sinh viên.', 'The tutor is assigned to provide students with help and support.']],
  },
};
