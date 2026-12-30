# Database Relationships (31 MongoDB Collections)

1. **`users`** — Core identity (`name`, `email`, `passwordHash`, `role`, `isVerified`, `isActive`, `lastSeen`).
2. **`studentProfiles`** — 1:1 with `users` (`userId`), links to `standards` (`standardId`) and assigned Course Captain (`assignedTutorId` -> `users`).
3. **`tutorProfiles`** — 1:1 with `users` (`userId`), references `subjects` and `assignedStandards`.
4. **`standards`** — Academic classes (Standard 6–12).
5. **`subjects`** — Belongs to `standards` (`standardId`).
6. **`chapters`** — Belongs to `subjects` (`subjectId`), ordered by `order` / `chapterNumber`.
7. **`lectures`** — Belongs to `chapters` (`chapterId`), stores video URL and duration.
8. **`learningResources`** — Attached to `chapters` (`chapterId`) and optionally `lectures` (`lectureId`).
9. **`enrollments`** — Links `users` (`studentId`) to `standards` (`standardId`), tracking `completedLectures`, `favoriteLectures`, and per-lecture watch position.
10. **`tutorAssignments`** — Maps `tutorId` -> `studentId` (`users`), managed by Admin (`assignedBy`).
11. **`videoComments`** — Threaded comments on `lectures` (`lectureId`) with `parentCommentId` self-reference.
12. **`doubtThreads`** — Connects `studentId`, `tutorId`, `subjectId`, `chapterId`, `lectureId`, storing `AIResponse`, `followUps`, and `tutorResponse`.
13. **`privateNotes`** — Strictly owned by `studentId` (`users`), optionally linked to `subjectId`, `chapterId`, `lectureId`.
14. **`chatConversations`** — Unique 1:1 pair `(studentId, tutorId)`.
15. **`chatMessages`** — Belongs to `chatConversations` (`conversationId`) and `senderId` (`users`).
16. **`studySessions`** — Live classes scheduled by `tutorId` for `standardId`/`subjectId`, listing `assignedStudentIds` and `attendees`.
17. **`studyGoals`** — Personal daily/weekly/monthly goals owned by `studentId`.
18. **`studyActivities`** — Daily aggregated study minutes, lectures watched, and tests attempted per `(studentId, date)`.
19. **`competitions`** — Quiz matches referencing `standardId`, `subjectId`, and `questionIds`.
20. **`competitionParticipants`** — Scores, ranks, and XP for human and AI bot participants in a `competitionId`.
21. **`communityPosts`** — Subject-wise forum posts referencing `authorId`, `standardId`, `subjectId`, `chapterId`, and `acceptedCommentId`.
22. **`communityComments`** — Replies on `communityPosts` (`postId`), supporting both human and AI comments.
23. **`questions`** — Question bank tagged by `standardId`, `subjectId`, `chapterId`, `difficulty`, and `questionType`.
24. **`exams`** — Chapter, subject, custom, or official exams referencing `questionIds`.
25. **`examAttempts`** — Student attempt metadata, scores, status, and `proctoringEvents`.
26. **`examAnswers`** — Per-question responses linked to `attemptId` and `questionId`.
27. **`notifications`** — Real-time & persistent notifications for `recipientId`.
28. **`achievements`** — Unlockable badge definitions.
29. **`userAchievements`** — Earned badges linking `userId` and `achievementId`.
30. **`reports`** — Moderation reports filed by `reporterId` against posts/comments.
31. **`refreshTokens`** — Hashed rotating refresh tokens with TTL auto-expiration.
