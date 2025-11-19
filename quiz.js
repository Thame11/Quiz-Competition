// ----------------------------------------------------
// 1. تعريف الفئة (Class) لمنطق اللعبة بالكامل
// ----------------------------------------------------
class QuizGame {
    constructor() {
        // حالة اللعبة الداخلية
        this.questions = [];
        this.currentQuestionIndex = 0;
        this.score = 0;
        this.answered = false;
        this.timer = null;
        this.TIME_LIMIT = 10;
        this.JSON_URL = 'questions.json'; // مسار ملف الأسئلة

        // ربط عناصر DOM
        this.questionElement = document.getElementById('questionElement');
        this.optionsContainer = document.getElementById('optionsContainer');
        this.scoreElement = document.getElementById('scoreElement');
        this.timerElement = document.getElementById('timerElement');
        this.nextButton = document.getElementById('nextButton');
        this.startButton = document.getElementById('startButton');
        this.feedbackElement = document.getElementById('feedbackElement');
        this.progressBar = document.getElementById('progressBar');
        this.progressText = document.getElementById('progressText');

        // ربط معالجات الأحداث (Events)
        this.startButton.onclick = () => this.startGame();
        this.nextButton.onclick = () => this.nextQuestion();

        // إعداد واجهة المستخدم الأولية
        this.initUI();
    }
    
    // إعداد الواجهة المبدئي
    initUI() {
        this.timerElement.textContent = `الوقت المتاح: ${this.TIME_LIMIT} ثواني`;
        this.scoreElement.textContent = 'النتيجة: 0';
        this.progressText.textContent = 'المسابقة لم تبدأ بعد.';
        this.progressBar.style.width = '0%';
    }

    // 2. تحميل الأسئلة من ملف JSON (عملية غير متزامنة)
    async fetchQuestions() {
        try {
            this.questionElement.textContent = "جاري تحميل الأسئلة...";
            const response = await fetch(this.JSON_URL);
            
            if (!response.ok) {
                throw new Error(`خطأ في تحميل الملف: ${response.statusText}`);
            }

            this.questions = await response.json();
            this.questionElement.textContent = "الأسئلة جاهزة. ابدأ التحدي!";
            this.progressText.textContent = `0 من ${this.questions.length}`;

        } catch (error) {
            console.error("حدث خطأ أثناء تحميل الأسئلة:", error);
            this.questionElement.textContent = "فشل تحميل الأسئلة. تحقق من ملف questions.json";
            this.startButton.disabled = true;
        }
    }

    // 3. بدء اللعبة (نداء غير متزامن)
    async startGame() {
        // تأكد من تحميل الأسئلة أولا إذا لم تكن موجودة
        if (this.questions.length === 0) {
            await this.fetchQuestions();
        }
        
        if (this.questions.length === 0) return;

        this.currentQuestionIndex = 0;
        this.score = 0;
        this.scoreElement.textContent = 'النتيجة: 0';
        this.startButton.style.display = 'none';
        this.feedbackElement.textContent = '';
        
        this.displayQuestion();
    }

    // 4. عرض السؤال الحالي
    displayQuestion() {
        if (this.currentQuestionIndex >= this.questions.length) {
            this.endGame();
            return;
        }

        const currentQuestion = this.questions[this.currentQuestionIndex];
        this.questionElement.textContent = currentQuestion.question;
        this.optionsContainer.innerHTML = '';
        this.nextButton.style.display = 'none';
        this.answered = false;
        this.feedbackElement.textContent = '';
        
        this.updateProgress();
        this.startTimer();

        // إنشاء أزرار الخيارات
        currentQuestion.options.forEach(option => {
            const button = document.createElement('button');
            button.textContent = option;
            button.classList.add('option-btn');
            button.onclick = () => this.checkAnswer(option, currentQuestion.answer, button);
            this.optionsContainer.appendChild(button);
        });
    }

    // 5. التحقق من الإجابة
    checkAnswer(selectedOption, correctAnswer, clickedButton) {
        if (this.answered) return; 

        this.stopTimer();
        this.answered = true;
        
        if (selectedOption === correctAnswer) {
            this.score++;
            this.feedbackElement.textContent = "✅ إجابة صحيحة! أحسنت.";
        } else {
            this.feedbackElement.textContent = "❌ إجابة خاطئة. حاول في السؤال التالي.";
        }
        
        this.scoreElement.textContent = `النتيجة: ${this.score}`;
        this.disableOptions(correctAnswer, clickedButton);
        this.nextButton.style.display = 'block';
    }

    // 6. الانتقال إلى السؤال التالي
    nextQuestion() {
        this.currentQuestionIndex++;
        this.displayQuestion();
    }
    
    // 7. تحديث شريط التقدم
    updateProgress() {
        const total = this.questions.length;
        const current = this.currentQuestionIndex;
        const percentage = (current / total) * 100;
        
        this.progressBar.style.width = `${percentage}%`;
        this.progressText.textContent = `${current} من ${total} سؤال`;
    }

    // 8. وظائف المؤقت
    startTimer() {
        let timeLeft = this.TIME_LIMIT;
        this.timerElement.textContent = `الوقت المتبقي: ${timeLeft} ثواني`;
        this.timerElement.classList.remove('warning'); // إزالة اللون الأحمر

        clearInterval(this.timer); 

        this.timer = setInterval(() => {
            timeLeft--;
            this.timerElement.textContent = `الوقت المتبقي: ${timeLeft} ثواني`;
            
            // تغيير اللون ليكون أكثر درامية في الثواني الأخيرة
            if (timeLeft <= 3) {
                this.timerElement.classList.add('warning');
            }

            if (timeLeft <= 0) {
                clearInterval(this.timer);
                this.timeExpired();
            }
        }, 1000); 
    }

    stopTimer() {
        clearInterval(this.timer);
        this.timerElement.classList.remove('warning');
    }

    timeExpired() {
        if (!this.answered) {
            this.answered = true;
            this.feedbackElement.textContent = "⏳ انتهى الوقت! تم احتساب الإجابة كخاطئة.";
            this.disableOptions(this.questions[this.currentQuestionIndex].answer, null);
            this.nextButton.style.display = 'block';
        }
    }

    // وظيفة مساعدة لتعطيل الأزرار وتلوينها
    disableOptions(correctAnswer, clickedButton) {
        Array.from(this.optionsContainer.children).forEach(button => {
            button.disabled = true;

            if (button.textContent === correctAnswer) {
                button.classList.add('correct');
            } else if (button === clickedButton) {
                button.classList.add('incorrect');
            }
        });
    }

    // 9. إنهاء اللعبة
    endGame() {
        this.stopTimer();
        this.updateProgress(); // إكمال الشريط لـ 100%
        
        this.questionElement.textContent = `انتهى التحدي! نتيجتك النهائية هي ${this.score} من ${this.questions.length}.`;
        this.optionsContainer.innerHTML = '';
        this.nextButton.style.display = 'none';
        this.startButton.style.display = 'block';
        this.timerElement.textContent = "انتهت المسابقة";
        this.feedbackElement.textContent = `مستوى التحدي: ( ${this.score} إجابة صحيحة )`;
        this.progressText.textContent = `المسابقة منتهية.`;
    }
}

// إنشاء مثيل (Instance) واحد من اللعبة لبدء التشغيل
const game = new QuizGame();
game.fetchQuestions(); // بدء تحميل الأسئلة عند تحميل الصفحة