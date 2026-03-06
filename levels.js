const fs = require('fs');
const path = require('path');

// مسار ملف تخزين البيانات (يمكن استبداله بـ MongoDB لاحقاً)
const DATA_PATH = path.join(__dirname, 'user_levels.json');

// تحميل البيانات من الملف
function loadData() {
    if (!fs.existsSync(DATA_PATH)) {
        return {};
    }
    try {
        const data = fs.readFileSync(DATA_PATH, 'utf8');
        return JSON.parse(data);
    } catch (error) {
        console.error('Error loading levels data:', error);
        return {};
    }
}

// حفظ البيانات في الملف
function saveData(data) {
    try {
        fs.writeFileSync(DATA_PATH, JSON.stringify(data, null, 2), 'utf8');
    } catch (error) {
        console.error('Error saving levels data:', error);
    }
}

// حساب الخبرة المطلوبة للمستوى التالي
// معادلة: 100 * (المستوى ^ 1.5)
function getExpForLevel(level) {
    return Math.floor(100 * Math.pow(level, 1.5));
}

// الحصول على رتبة بناءً على المستوى
function getRankName(level) {
    if (level < 5) return 'مبتدئ 🌱';
    if (level < 10) return 'مغامر 🏹';
    if (level < 20) return 'محارب ⚔️';
    if (level < 35) return 'فارس 🛡️';
    if (level < 50) return 'نخبة ✨';
    if (level < 75) return 'أسطورة 🏆';
    if (level < 100) return 'خالد 🔥';
    return 'إله الحرب 👑';
}

const levels = {
    // إضافة خبرة للمستخدم
    addExp: (userId, userName, expAmount = 5) => {
        const data = loadData();
        if (!data[userId]) {
            data[userId] = {
                name: userName,
                level: 1,
                exp: 0,
                totalExp: 0,
                messages: 0,
                lastUpdate: Date.now()
            };
        }

        const user = data[userId];
        
        // منع السبام (إضافة خبرة مرة واحدة كل 10 ثوانٍ كحد أقصى)
        const now = Date.now();
        if (now - user.lastUpdate < 10000 && expAmount < 50) {
            user.messages += 1;
            saveData(data);
            return { leveledUp: false, user };
        }

        user.exp += expAmount;
        user.totalExp += expAmount;
        user.messages += 1;
        user.lastUpdate = now;
        user.name = userName; // تحديث الاسم في حال تغير

        let leveledUp = false;
        let nextLevelExp = getExpForLevel(user.level);

        // التحقق من ارتقاء المستوى
        while (user.exp >= nextLevelExp) {
            user.exp -= nextLevelExp;
            user.level += 1;
            leveledUp = true;
            nextLevelExp = getExpForLevel(user.level);
        }

        saveData(data);
        return { leveledUp, user };
    },

    // الحصول على معلومات المستخدم
    getUserStats: (userId) => {
        const data = loadData();
        const user = data[userId];
        if (!user) return null;

        return {
            ...user,
            nextLevelExp: getExpForLevel(user.level),
            rank: getRankName(user.level),
            progress: Math.floor((user.exp / getExpForLevel(user.level)) * 100)
        };
    },

    // الحصول على قائمة المتصدرين
    getLeaderboard: (limit = 10) => {
        const data = loadData();
        const sorted = Object.entries(data)
            .map(([id, stats]) => ({ id, ...stats }))
            .sort((a, b) => b.totalExp - a.totalExp)
            .slice(0, limit);
        
        return sorted.map((u, index) => ({
            rank: index + 1,
            ...u,
            rankName: getRankName(u.level)
        }));
    }
};

module.exports = levels;
