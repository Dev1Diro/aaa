const express = require('express');
const mongoose = require('mongoose');
const app = express();
const PORT = process.env.PORT || 3000;

// Render 환경변수에서 가져올 값들
const MONGO_URI = process.env.MONGO_URI;
const ADMIN_KEY = process.env.API_KEY;

app.use(express.json());

// 1. MongoDB 연결
mongoose.connect(MONGO_URI)
    .then(() => console.log("✅ MongoDB 연결 성공!"))
    .catch(err => console.error("❌ MongoDB 연결 에러:", err));

// 2. 데이터 구조(Schema) 정의
const userSchema = new mongoose.Schema({
    userId: { type: Number, required: true, unique: true },
    raised: { type: Number, default: 0 },
    donated: { type: Number, default: 0 }
});
const User = mongoose.model('User', userSchema);

// 3. [보안] API 키 검사 미들웨어
const authenticate = (req, res, next) => {
    const clientKey = req.headers['x-api-key'];
    if (clientKey !== ADMIN_KEY) {
        return res.status(403).json({ success: false, message: "인증 실패" });
    }
    next();
};

// 4. [POST] 데이터 업데이트 (저장)
app.post('/update', authenticate, async (req, res) => {
    const { userId, raised, donated } = req.body;
    try {
        const user = await User.findOneAndUpdate(
            { userId },
            { $set: { raised, donated } },
            { upsert: true, new: true }
        );
        res.status(200).json({ success: true, data: user });
    } catch (err) {
        res.status(500).json({ success: false, error: err.message });
    }
});

// 5. [GET] 데이터 불러오기
app.get('/get/:userId', authenticate, async (req, res) => {
    try {
        const user = await User.findOne({ userId: req.params.userId });
        res.status(200).json(user || { userId: req.params.userId, raised: 0, donated: 0 });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

app.listen(PORT, () => console.log(`🚀 서버 실행 중: 포트 ${PORT}`));