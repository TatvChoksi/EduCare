import bcrypt from 'bcryptjs';
import { connectDB, disconnectDB } from '../config/db.js';
import {
  Achievement,
  Chapter,
  CommunityPost,
  DoubtThread,
  Enrollment,
  Exam,
  LearningResource,
  Lecture,
  Question,
  Standard,
  StudentProfile,
  StudyActivity,
  StudyGoal,
  Subject,
  TutorAssignment,
  TutorProfile,
  User
} from '../models/index.js';

async function seed() {
  await connectDB();
  console.log('Seeding EduNova database...');

  const passwordHash = await bcrypt.hash('Password@123', 12);

  // 1. Admin
  let admin = await User.findOne({ email: 'admin@edunova.local' });
  if (!admin) {
    admin = await User.create({
      name: 'Platform Administrator',
      email: 'admin@edunova.local',
      mobile: '9999999999',
      passwordHash: await bcrypt.hash('Admin@123456', 12),
      role: 'admin',
      isVerified: true,
      isActive: true
    });
  }

  // 2. Standards 6 to 12
  const standardLevels = [6, 7, 8, 9, 10, 11, 12];
  const standardsMap = {};
  for (const level of standardLevels) {
    let std = await Standard.findOne({ level });
    if (!std) {
      std = await Standard.create({
        name: `Standard ${level}`,
        level,
        description: `Complete academic curriculum for Class ${level}`,
        isActive: true
      });
    }
    standardsMap[level] = std;
  }

  const std10 = standardsMap[10];

  // 3. Subjects for Standard 10 (and sample for 9)
  const std10SubjectsData = [
    {
      name: 'Mathematics',
      description: 'Algebra, Quadratic Equations, Trigonometry, Coordinate Geometry, and Statistics.',
      teacherName: 'Dr. Kavita Sharma'
    },
    {
      name: 'Science',
      description: 'Chemical Reactions, Acids & Bases, Electricity, Light, and Life Processes.',
      teacherName: 'Prof. Arjun Verma'
    },
    {
      name: 'English',
      description: 'Reading Comprehension, Grammar, Literature, and Essay Writing.',
      teacherName: 'Ms. Elena Dsouza'
    },
    {
      name: 'Social Science',
      description: 'Modern History, Democratic Politics, Geography, and Economics.',
      teacherName: 'Mr. Rakesh Nair'
    }
  ];

  const subjects = [];
  for (const sData of std10SubjectsData) {
    let subj = await Subject.findOne({ standardId: std10._id, name: sData.name });
    if (!subj) {
      subj = await Subject.create({
        standardId: std10._id,
        ...sData,
        isPublished: true
      });
    }
    subjects.push(subj);
  }

  const mathSubject = subjects[0];
  const scienceSubject = subjects[1];

  // 4. Chapters & Lectures
  const chaptersSeed = [
    {
      subject: mathSubject,
      chapterNumber: 1,
      title: 'Quadratic Equations',
      description: 'Standard form, factorization, completing the square, and discriminant nature of roots.',
      lectures: [
        {
          title: 'Introduction to Quadratic Equations',
          description: 'Understanding ax² + bx + c = 0 and real-world modeling.',
          videoUrl: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerBlazes.mp4',
          duration: 720,
          order: 1
        },
        {
          title: 'Solving by Factorization & Quadratic Formula',
          description: 'Step-by-step root finding and discriminant analysis.',
          videoUrl: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerEscapes.mp4',
          duration: 940,
          order: 2
        }
      ]
    },
    {
      subject: mathSubject,
      chapterNumber: 2,
      title: 'Trigonometry Essentials',
      description: 'Trigonometric ratios, identities, and heights & distances.',
      lectures: [
        {
          title: 'Trigonometric Ratios & Standard Angles',
          description: 'Sine, cosine, tangent and 0° to 90° table.',
          videoUrl: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerFun.mp4',
          duration: 810,
          order: 1
        }
      ]
    },
    {
      subject: scienceSubject,
      chapterNumber: 1,
      title: 'Electricity & Circuits',
      description: 'Electric current, Ohm’s law, resistance in series and parallel, and heating effect.',
      lectures: [
        {
          title: 'Current, Potential Difference & Ohm’s Law',
          description: 'V = IR with circuit diagrams and numerical examples.',
          videoUrl: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerJoy.mp4',
          duration: 780,
          order: 1
        }
      ]
    }
  ];

  const createdChapters = [];
  const createdLectures = [];

  for (const cData of chaptersSeed) {
    let ch = await Chapter.findOne({ subjectId: cData.subject._id, chapterNumber: cData.chapterNumber });
    if (!ch) {
      ch = await Chapter.create({
        subjectId: cData.subject._id,
        title: cData.title,
        description: cData.description,
        chapterNumber: cData.chapterNumber,
        order: cData.chapterNumber,
        isPublished: true
      });
    }
    createdChapters.push(ch);

    for (const lData of cData.lectures) {
      let lec = await Lecture.findOne({ chapterId: ch._id, title: lData.title });
      if (!lec) {
        lec = await Lecture.create({
          chapterId: ch._id,
          ...lData,
          isPublished: true
        });
      }
      createdLectures.push(lec);
    }

    const existingRes = await LearningResource.findOne({ chapterId: ch._id });
    if (!existingRes) {
      await LearningResource.create([
        {
          chapterId: ch._id,
          title: `${cData.title} — Concise Summary Notes`,
          type: 'note',
          content: `Key formulas and concepts for ${cData.title}. Review definitions, standard forms, and solved examples before attempting the chapter test.`
        },
        {
          chapterId: ch._id,
          title: `${cData.title} — Important Board Questions`,
          type: 'important_q',
          content: `1. State and derive the core theorem in ${cData.title}.\n2. Solve 3 progressive application problems.`
        },
        {
          chapterId: ch._id,
          title: `${cData.title} — Practice Worksheet`,
          type: 'practice_q',
          content: `Complete 10 mixed-difficulty problems from ${cData.title} within 25 minutes.`
        }
      ]);
    }
  }

  // 5. Tutor & Student accounts
  let tutor = await User.findOne({ email: 'tutor@edunova.local' });
  if (!tutor) {
    tutor = await User.create({
      name: 'Dr. Kavita Sharma',
      email: 'tutor@edunova.local',
      mobile: '9876543210',
      passwordHash,
      role: 'tutor',
      isVerified: true,
      isActive: true
    });
    await TutorProfile.create({
      userId: tutor._id,
      qualification: 'Ph.D. in Mathematics & Education',
      subjects: [mathSubject._id, scienceSubject._id],
      assignedStandards: [std10._id],
      experience: '8 years',
      availability: 'Mon–Sat, 4:00 PM – 8:00 PM',
      isApproved: true
    });
  }

  let student = await User.findOne({ email: 'student@edunova.local' });
  if (!student) {
    student = await User.create({
      name: 'Aarav Patel',
      email: 'student@edunova.local',
      mobile: '9123456780',
      passwordHash,
      role: 'student',
      isVerified: true,
      isActive: true
    });
    await StudentProfile.create({
      userId: student._id,
      standardId: std10._id,
      assignedTutorId: tutor._id,
      bio: 'Standard 10 learner preparing for board exams and Olympiad quizzes.',
      currentStreak: 5,
      totalXP: 420,
      lastStudyDate: new Date(),
      studyStats: {
        totalStudyMinutes: 360,
        completedLectures: 1,
        completedChapters: 0,
        totalTestsAttempted: 1,
        averageTestScore: 80
      }
    });
    await Enrollment.create({
      studentId: student._id,
      standardId: std10._id,
      completedLectures: createdLectures.length ? [createdLectures[0]._id] : [],
      lectureProgress: createdLectures.length
        ? [{ lectureId: createdLectures[0]._id, watchedSeconds: 720, completed: true }]
        : []
    });
    await TutorAssignment.create({
      tutorId: tutor._id,
      studentId: student._id,
      assignedBy: admin._id,
      isActive: true
    });
  }

  // 6. Sample Study Goals & Activity
  const existingGoals = await StudyGoal.countDocuments({ studentId: student._id });
  if (existingGoals === 0) {
    const nextWeek = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
    await StudyGoal.create([
      {
        studentId: student._id,
        title: 'Study 2 hours daily',
        goalType: 'daily',
        metric: 'hours',
        targetValue: 2,
        currentValue: 1.5,
        endDate: nextWeek,
        status: 'active'
      },
      {
        studentId: student._id,
        title: 'Complete 2 chapters this week',
        goalType: 'weekly',
        metric: 'chapters',
        targetValue: 2,
        currentValue: 1,
        endDate: nextWeek,
        status: 'active'
      }
    ]);
  }

  const todayStr = new Date().toISOString().slice(0, 10);
  await StudyActivity.updateOne(
    { studentId: student._id, date: todayStr },
    { $setOnInsert: { minutesSpent: 75, lecturesWatched: 2, chaptersCompleted: 0, testsAttempted: 1 } },
    { upsert: true }
  );

  // 7. Questions & Chapter Exam
  const existingQuestions = await Question.countDocuments({ standardId: std10._id });
  if (existingQuestions === 0 && createdChapters.length >= 2) {
    const chQuad = createdChapters[0];
    const chTrig = createdChapters[1];
    const chElec = createdChapters[2];

    const questions = await Question.create([
      {
        standardId: std10._id,
        subjectId: mathSubject._id,
        chapterId: chQuad._id,
        questionText: 'What is the discriminant of the quadratic equation 2x² - 4x + 2 = 0?',
        questionType: 'mcq',
        options: ['0', '8', '-8', '16'],
        correctAnswer: '0',
        explanation: 'D = b² - 4ac = (-4)² - 4(2)(2) = 16 - 16 = 0.',
        difficulty: 'easy',
        marks: 2,
        negativeMarks: 0.5,
        createdBy: admin._id
      },
      {
        standardId: std10._id,
        subjectId: mathSubject._id,
        chapterId: chQuad._id,
        questionText: 'A quadratic equation with D > 0 has two distinct real roots.',
        questionType: 'true_false',
        options: ['True', 'False'],
        correctAnswer: 'True',
        explanation: 'When discriminant b² - 4ac > 0, the two roots are real and unequal.',
        difficulty: 'easy',
        marks: 1,
        negativeMarks: 0,
        createdBy: admin._id
      },
      {
        standardId: std10._id,
        subjectId: mathSubject._id,
        chapterId: chQuad._id,
        questionText: 'Find the positive root of x² - 5x + 6 = 0 (enter smaller root first if asked, or enter 2).',
        questionType: 'numerical',
        options: [],
        correctAnswer: '2',
        explanation: '(x - 2)(x - 3) = 0 gives x = 2 or x = 3.',
        difficulty: 'medium',
        marks: 2,
        negativeMarks: 0,
        createdBy: admin._id
      },
      {
        standardId: std10._id,
        subjectId: mathSubject._id,
        chapterId: chQuad._id,
        questionText: 'Which of the following are roots of x² - 9 = 0?',
        questionType: 'msq',
        options: ['3', '-3', '9', '0'],
        correctAnswer: ['3', '-3'],
        explanation: 'x² = 9 implies x = +3 and x = -3.',
        difficulty: 'medium',
        marks: 2,
        negativeMarks: 0.5,
        createdBy: admin._id
      },
      {
        standardId: std10._id,
        subjectId: mathSubject._id,
        chapterId: chTrig._id,
        questionText: 'What is the value of sin(30°) + cos(60°)?',
        questionType: 'mcq',
        options: ['1', '0.5', '√3/2', '0'],
        correctAnswer: '1',
        explanation: 'sin(30°) = 1/2 and cos(60°) = 1/2, so their sum is 1.',
        difficulty: 'easy',
        marks: 2,
        negativeMarks: 0.5,
        createdBy: admin._id
      },
      {
        standardId: std10._id,
        subjectId: scienceSubject._id,
        chapterId: chElec._id,
        questionText: 'According to Ohm’s Law, if V = 12V and R = 4Ω, what is the current I in Amperes?',
        questionType: 'numerical',
        options: [],
        correctAnswer: '3',
        explanation: 'I = V / R = 12 / 4 = 3 A.',
        difficulty: 'easy',
        marks: 2,
        negativeMarks: 0,
        createdBy: admin._id
      }
    ]);

    const mathQuestions = questions.filter((q) => String(q.subjectId) === String(mathSubject._id));
    await Exam.create({
      title: 'Quadratic Equations — Chapter Quiz',
      examType: 'chapter',
      standardId: std10._id,
      subjectId: mathSubject._id,
      chapterIds: [chQuad._id],
      duration: 20,
      totalMarks: mathQuestions.slice(0, 4).reduce((s, q) => s + q.marks, 0),
      negativeMarking: true,
      questionIds: mathQuestions.slice(0, 4).map((q) => q._id),
      isProctored: false,
      releaseAnswersAfterSubmit: true,
      createdBy: admin._id
    });

    await Exam.create({
      title: 'Standard 10 Mathematics — Proctored Mock Exam',
      examType: 'subject',
      standardId: std10._id,
      subjectId: mathSubject._id,
      chapterIds: [chQuad._id, chTrig._id],
      duration: 30,
      totalMarks: mathQuestions.reduce((s, q) => s + q.marks, 0),
      negativeMarking: true,
      questionIds: mathQuestions.map((q) => q._id),
      isProctored: true,
      releaseAnswersAfterSubmit: true,
      createdBy: admin._id
    });
  }

  // 8. Achievements
  const achCount = await Achievement.countDocuments();
  if (achCount === 0) {
    await Achievement.create([
      { code: 'FIRST_LECTURE', title: 'First Step', description: 'Completed your first video lecture', criteriaType: 'lectures', threshold: 1, xpReward: 50 },
      { code: 'STREAK_7', title: '7-Day Scholar', description: 'Maintained a 7-day study streak', criteriaType: 'streak', threshold: 7, xpReward: 150 },
      { code: 'QUIZ_MASTER', title: 'Quiz Master', description: 'Scored 80%+ in an examination', criteriaType: 'exam_score', threshold: 80, xpReward: 100 }
    ]);
  }

  // 9. Sample Community Post & Doubt
  const postCount = await CommunityPost.countDocuments();
  if (postCount === 0 && createdChapters.length > 0) {
    await CommunityPost.create({
      authorId: student._id,
      standardId: std10._id,
      subjectId: mathSubject._id,
      chapterId: createdChapters[0]._id,
      title: 'When should we use completing the square vs quadratic formula?',
      content: 'Both methods solve any quadratic equation, but I want to know which is faster in board exams when coefficients are large.',
      tags: ['quadratic-equations', 'exam-tips'],
      status: 'active'
    });
  }

  const doubtCount = await DoubtThread.countDocuments();
  if (doubtCount === 0 && createdLectures.length > 0) {
    await DoubtThread.create({
      studentId: student._id,
      tutorId: tutor._id,
      subjectId: mathSubject._id,
      chapterId: createdChapters[0]._id,
      lectureId: createdLectures[0]._id,
      question: 'Why cannot the leading coefficient a be 0 in ax² + bx + c = 0?',
      AIResponse: {
        text: 'If a = 0, the x² term disappears and the equation becomes bx + c = 0, which is a linear equation rather than a quadratic equation.',
        model: 'EduNova-AI',
        uncertain: false,
        generatedAt: new Date()
      },
      tutorRequested: true,
      status: 'pending'
    });
  }

  console.log('Seed completed successfully!');
  console.log('Demo Credentials:');
  console.log('  Admin:   admin@edunova.local / Admin@123456');
  console.log('  Tutor:   tutor@edunova.local / Password@123');
  console.log('  Student: student@edunova.local / Password@123');

  await disconnectDB();
}

seed().catch(async (err) => {
  console.error('Seed failed:', err);
  await disconnectDB();
  process.exit(1);
});
