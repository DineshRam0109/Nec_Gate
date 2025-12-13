// ✅ FIXED practiceEvaluator.js - Consolidated and improved version

/**
 * Validate answer format before submission
 * @param {Array} answers - Array of user answers
 * @returns {Object} - Validation result
 */
export const validateAnswers = (answers) => {
  if (!Array.isArray(answers)) {
    return {
      valid: false,
      error: 'Answers must be an array'
    };
  }

  if (answers.length === 0) {
    return {
      valid: false,
      error: 'Cannot submit empty answers'
    };
  }

  const invalidAnswers = answers.filter(a => 
    !a.question_id || 
    a.user_answer === undefined || 
    a.user_answer === null
  );

  if (invalidAnswers.length > 0) {
    return {
      valid: false,
      error: `${invalidAnswers.length} answer(s) are missing question_id or user_answer`,
      invalidAnswers
    };
  }

  return {
    valid: true
  };
};

/**
 * Evaluate student answers against correct answers
 * @param {Array} questions - Array of question objects with correct_answer and marks
 * @param {Array} answers - Array of user answer objects with question_id and user_answer
 * @returns {Object} - Evaluation result with score, percentage, and detailed evaluation
 */
export const evaluateAnswers = (questions, answers) => {
  // Validate inputs
  if (!Array.isArray(questions) || !Array.isArray(answers)) {
    throw new Error('Questions and answers must be arrays');
  }

  // Create a map of answers for quick lookup
  const answerMap = {};
  answers.forEach(answer => {
    answerMap[answer.question_id] = String(answer.user_answer || '').trim();
  });

  let totalScore = 0;
  let totalMarks = 0;
  let correctCount = 0;
  const evaluation = [];

  questions.forEach(question => {
    const questionId = question.question_id;
    const questionType = question.question_type;
    const correctAnswer = String(question.correct_answer || '').trim();
    const userAnswer = answerMap[questionId] || '';
    const marks = parseFloat(question.marks) || 0;

    totalMarks += marks;

    let isCorrect = false;
    let marksObtained = 0;

    // ✅ Proper answer comparison based on question type
    if (questionType === 'MCQ') {
      // MCQ: Single correct answer (A, B, C, or D)
      isCorrect = userAnswer.toUpperCase() === correctAnswer.toUpperCase();
    } 
    else if (questionType === 'MSQ') {
      // MSQ: Multiple correct answers (e.g., "A,C" or "B,D")
      // Sort both answers and compare (handle empty cases)
      console.log(correctAnswer,userAnswer);
      const normalize = (str) => {
  if (!str) return '';
  // find all single-letter options A–D in the string (case-insensitive)
  const matches = str.toUpperCase().match(/[A-D]/g);
  if (!matches) return '';
  // deduplicate, sort, and join with comma
  return Array.from(new Set(matches)).sort().join(',');
};
      const correctAnswersSorted = normalize(correctAnswer);
        
      
      const userAnswersSorted = normalize(userAnswer);
       
      console.log(correctAnswersSorted,userAnswersSorted);
      isCorrect = userAnswersSorted === correctAnswersSorted;
    } 
    else if (questionType === 'NAT') {
      // NAT: Numerical Answer Type
      // Convert both to numbers and compare with tolerance
      const correctNum = parseFloat(correctAnswer);
      const userNum = parseFloat(userAnswer);
      
      if (!isNaN(correctNum) && !isNaN(userNum)) {
        // Allow small floating point differences (0.01 tolerance)
        const tolerance = 0.01;
        isCorrect = Math.abs(correctNum - userNum) <= tolerance;
      } else {
        isCorrect = false;
      }
    } 
    else {
      // Fallback: Exact string match
      isCorrect = userAnswer === correctAnswer;
    }

    // Award marks if correct
    if (isCorrect) {
      marksObtained = marks;
      totalScore += marks;
      correctCount++;
    }

    // Store detailed evaluation
    evaluation.push({
      question_id: questionId,
      question_type: questionType,
      question_text: question.question_text || '',
      user_answer: userAnswer || 'Not answered',
      correct_answer: correctAnswer,
      is_correct: isCorrect,
      marks_obtained: parseFloat(marksObtained.toFixed(2)),
      max_marks: marks
    });
  });

  // Calculate percentage
  const percentage = totalMarks > 0 ? (totalScore / totalMarks) * 100 : 0;

  return {
    totalScore: parseFloat(totalScore.toFixed(2)),
    totalMarks: parseFloat(totalMarks.toFixed(2)),
    percentage: parseFloat(percentage.toFixed(2)),
    correctCount,
    totalQuestions: questions.length,
    evaluation
  };
};