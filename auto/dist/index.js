"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const server_1 = require("@apollo/server");
const standalone_1 = require("@apollo/server/standalone");
const axios_1 = __importDefault(require("axios"));
const jsonwebtoken_1 = __importDefault(require("jsonwebtoken"));
const mongoose_1 = __importDefault(require("mongoose"));
const SECRET_KEY = "super_secret_key_for_coursework";
// Подключение к БД
mongoose_1.default.connect('mongodb://127.0.0.1:27017/journal_db')
    .then(() => console.log('✅ MongoDB подключена (Gateway)'))
    .catch(err => console.error('❌ Ошибка БД:', err));
const UserSchema = new mongoose_1.default.Schema({
    username: { type: String, required: true, unique: true },
    password: { type: String, required: true }
});
const User = mongoose_1.default.model('User', UserSchema);
const typeDefs = `#graphql
  type Journal {
    _id: String
    title: String
    price: Int
    category: String
    description: String
  }

  type Subscription {
    _id: String
    userId: String
    journalId: String
    startDate: String
    endDate: String
    journal: Journal
  }

  type AuthPayload {
    token: String!
    userId: String!
    username: String!
  }

  type Query {
    journals: [Journal]
    mySubscriptions: [Subscription] # Теперь не требует userId, берет из токена
  }

  type Mutation {
    login(username: String!, password: String!): AuthPayload
    register(username: String!, password: String!): AuthPayload
    createSubscription(journalId: String!, endDate: String!): Subscription
    cancelSubscription(subscriptionId: String!): Boolean
    renewSubscription(subscriptionId: String!, newEndDate: String!): Boolean
  }
`;
const resolvers = {
    Query: {
        journals: async () => {
            const response = await axios_1.default.get('http://localhost:4001/journals');
            return response.data;
        },
        mySubscriptions: async (_, __, context) => {
            if (!context.userId)
                throw new Error("Не авторизован");
            const subsResponse = await axios_1.default.get(`http://localhost:4002/subscriptions/${context.userId}`);
            const subscriptions = subsResponse.data;
            const enrichedSubscriptions = await Promise.all(subscriptions.map(async (sub) => {
                try {
                    const journalResponse = await axios_1.default.get(`http://localhost:4001/journals/${sub.journalId}`);
                    return { ...sub, journal: journalResponse.data };
                }
                catch (error) {
                    return { ...sub, journal: null };
                }
            }));
            return enrichedSubscriptions;
        }
    },
    Mutation: {
        login: async (_, { username, password }) => {
            const user = await User.findOne({ username, password });
            if (!user)
                throw new Error("Неверный логин или пароль");
            const token = jsonwebtoken_1.default.sign({ userId: user._id }, SECRET_KEY, { expiresIn: '1d' });
            return { token, userId: user._id.toString(), username: user.username };
        },
        register: async (_, { username, password }) => {
            const existingUser = await User.findOne({ username });
            if (existingUser)
                throw new Error("Пользователь уже существует");
            const newUser = await User.create({ username, password });
            const token = jsonwebtoken_1.default.sign({ userId: newUser._id }, SECRET_KEY, { expiresIn: '1d' });
            return { token, userId: newUser._id.toString(), username: newUser.username };
        },
        createSubscription: async (_, { journalId, endDate }, context) => {
            if (!context.userId)
                throw new Error("Не авторизован");
            const response = await axios_1.default.post('http://localhost:4002/subscriptions', {
                userId: context.userId, journalId, endDate
            });
            return response.data;
        },
        cancelSubscription: async (_, { subscriptionId }, context) => {
            if (!context.userId)
                throw new Error("Не авторизован");
            await axios_1.default.delete(`http://localhost:4002/subscriptions/${subscriptionId}`);
            return true;
        },
        renewSubscription: async (_, { subscriptionId, newEndDate }, context) => {
            if (!context.userId)
                throw new Error("Не авторизован");
            await axios_1.default.patch(`http://localhost:4002/subscriptions/${subscriptionId}`, { endDate: newEndDate });
            return true;
        }
    }
};
const server = new server_1.ApolloServer({ typeDefs, resolvers });
(0, standalone_1.startStandaloneServer)(server, {
    listen: { port: 4000 },
    context: async ({ req }) => {
        // Проверка JWT токена
        const token = req.headers.authorization || '';
        if (token) {
            try {
                const decoded = jsonwebtoken_1.default.verify(token.replace('Bearer ', ''), SECRET_KEY);
                return { userId: decoded.userId };
            }
            catch (err) {
                return { userId: null };
            }
        }
        return { userId: null };
    },
}).then(({ url }) => {
    console.log(`🚀 API Gateway (GraphQL) запущен на ${url}`);
});
