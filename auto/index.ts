import { ApolloServer } from '@apollo/server';
import { startStandaloneServer } from '@apollo/server/standalone';
import axios from 'axios';
import jwt from 'jsonwebtoken';
import mongoose from 'mongoose';

const SECRET_KEY = "super_secret_key_for_coursework";


mongoose.connect('mongodb://mongodb:27017/journal_db')
  .then(() => console.log('✅ MongoDB подключена (Gateway)'))
  .catch(err => console.error('❌ Ошибка БД:', err));

const UserSchema = new mongoose.Schema({
  username: { type: String, required: true, unique: true },
  password: { type: String, required: true }
});
const User = mongoose.model('User', UserSchema);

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
    mySubscriptions: [Subscription]
  }

  type Mutation {
    login(username: String!, password: String!): AuthPayload
    register(username: String!, password: String!): AuthPayload
    createSubscription(journalId: String!, endDate: String!): Subscription
    cancelSubscription(subscriptionId: String!): Boolean
    renewSubscription(subscriptionId: String!, newEndDate: String!): Boolean
    createJournal(title: String!, price: Int!, category: String!, description: String): Journal # <-- ДОБАВЛЕНО
  }
`;

const resolvers = {
  Query: {
    journals: async () => {
     
      const response = await axios.get('http://catalog:4001/journals');
      return response.data;
    },
    mySubscriptions: async (_: any, __: any, context: any) => {
      if (!context.userId) throw new Error("Не авторизован");
      
      
      const subsResponse = await axios.get(`http://subscription:4002/subscriptions/${context.userId}`);
      const subscriptions = subsResponse.data;

      const enrichedSubscriptions = await Promise.all(
        subscriptions.map(async (sub: any) => {
          try {
            
            const journalResponse = await axios.get(`http://catalog:4001/journals/${sub.journalId}`);
            return { ...sub, journal: journalResponse.data };
          } catch (error) {
            return { ...sub, journal: null };
          }
        })
      );
      return enrichedSubscriptions;
    }
  },
  
  Mutation: {
    
    createJournal: async (_: any, args: any) => {
      const response = await axios.post('http://catalog:4001/journals', args);
      return response.data;
    },
    

    login: async (_: any, { username, password }: any) => {
      const user = await User.findOne({ username, password });
      if (!user) throw new Error("Неверный логин или пароль");
      const token = jwt.sign({ userId: user._id }, SECRET_KEY, { expiresIn: '1d' });
      return { token, userId: user._id.toString(), username: user.username };
    },

    register: async (_: any, { username, password }: any) => {
      const existingUser = await User.findOne({ username });
      if (existingUser) throw new Error("Пользователь уже существует");
      const newUser = await User.create({ username, password });
      const token = jwt.sign({ userId: newUser._id }, SECRET_KEY, { expiresIn: '1d' });
      return { token, userId: newUser._id.toString(), username: newUser.username };
    },

    createSubscription: async (_: any, { journalId, endDate }: any, context: any) => {
      if (!context.userId) throw new Error("Не авторизован");
      
      const response = await axios.post('http://subscription:4002/subscriptions', {
        userId: context.userId, journalId, endDate
      });
      return response.data;
    },

    cancelSubscription: async (_: any, { subscriptionId }: any, context: any) => {
      if (!context.userId) throw new Error("Не авторизован");
      
      await axios.delete(`http://subscription:4002/subscriptions/${subscriptionId}`);
      return true;
    },

    renewSubscription: async (_: any, { subscriptionId, newEndDate }: any, context: any) => {
      if (!context.userId) throw new Error("Не авторизован");
      
      await axios.patch(`http://subscription:4002/subscriptions/${subscriptionId}`, { endDate: newEndDate });
      return true;
    }
  }
};

const server = new ApolloServer({ typeDefs, resolvers });

startStandaloneServer(server, {
  listen: { port: 4000 },
  context: async ({ req }) => {
    const token = req.headers.authorization || '';
    if (token) {
      try {
        const decoded = jwt.verify(token.replace('Bearer ', ''), SECRET_KEY) as { userId: string };
        return { userId: decoded.userId };
      } catch (err) {
        return { userId: null };
      }
    }
    return { userId: null };
  },
}).then(({ url }) => {
  console.log(` API Gateway (GraphQL) запущен на ${url}`);
});