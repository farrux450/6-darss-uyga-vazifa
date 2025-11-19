import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import TelegramBot from "node-telegram-bot-api";
import { Bot } from './bot.model';
import { Model } from 'mongoose';

@Injectable()
export class BotService {
  private bot: TelegramBot
  private teacherId: number = Number(process.env.TEACHER_ID)

  constructor(@InjectModel(Bot.name) private botModel: Model<Bot>) {
    this.bot = new TelegramBot(process.env.BOT_TOKEN as string, { polling: true });

    this.bot.onText(/\/start/, async (msg) => {
      const chatId: number = msg.chat.id
      const first_name: string = msg.from?.first_name || "unknown"

      const foundedStudent = await this.botModel.findOne({ chatId })

      if (chatId !== this.teacherId && !foundedStudent) {
        await this.botModel.create({ first_name, chatId })
        this.bot.sendMessage(chatId, "Murojatingizni qoldiring")
        this.bot.sendMessage(this.teacherId, "Yangi student " + first_name)
      } else {
        this.bot.sendMessage(chatId, "Murojatingizni qoldiring")
      }
    })


    // chat
    this.bot.on("message", (msg) => {
      const chatId: number = msg.chat.id
      const first_name: string = msg.from?.first_name || "unknown"

      if (msg.text) {
        // Ustozga murojat
        if (msg.text !== "/start" && chatId !== this.teacherId) {
          this.bot.sendMessage(this.teacherId, `chatId: ${chatId} ${first_name}: ${msg.text}`)
        }

        // Studentga murojat
        if (msg.text !== "/start" && msg.reply_to_message && chatId === this.teacherId) {
          const studentId = Number(msg.reply_to_message.text?.split(" ")[1] as string)

          this.bot.sendMessage(studentId, `${msg.text}`)
        }
      }

      // Ustozga murojat - sticker
      if (msg.sticker && chatId !== this.teacherId) {
        this.bot.sendMessage(this.teacherId, `chatId: ${chatId} ${first_name}`)
        this.bot.sendSticker(this.teacherId, msg.sticker.file_id)
      }

      // document
      if (msg.document && chatId !== this.teacherId) {
        this.bot.sendMessage(this.teacherId, `chatId: ${chatId} ${first_name}`)
        this.bot.sendDocument(this.teacherId, msg.document.file_id)
      }

      // video
      if (msg.video && chatId !== this.teacherId) {
        this.bot.sendMessage(this.teacherId, `chatId: ${chatId} ${first_name}`)
        this.bot.sendVideo(this.teacherId, msg.video.file_id)
      }

      // Studentga murojat (sticker)
      if (msg.sticker && msg.reply_to_message && chatId === this.teacherId) {
        const studentId = Number(msg.reply_to_message.text?.split(" ")[1] as string)
        this.bot.sendSticker(studentId, msg.sticker?.file_id)
      }

      // document
      if (msg.document && msg.reply_to_message && chatId === this.teacherId) {
        const studentId = Number(msg.reply_to_message.text?.split(" ")[1] as string)
        this.bot.sendDocument(studentId, msg.document?.file_id)
      }
    })


  //////////Matematika savolari
    const userSession: {
      [key: number]: {
        questions: { question: string; answer: number }[];
        index: number;
        correct: number;
      }
    } = {}

    // savol generator
function generateQuestions(count: number = 10) {
  const arr: { question: string; answer: number }[] = [];

  for (let i = 0; i < count; i++) {
    const a = Math.floor(Math.random() * 10) + 1;
    const b = Math.floor(Math.random() * 10) + 1;

    arr.push({
      question: `${a} + ${b} = ?`,
      answer: a + b
    });
  }

  return arr;
}

    // /quiz — testni boshlash
    this.bot.onText(/\/quiz/, (msg) => {
      const id = msg.chat.id

      userSession[id] = {
        questions: generateQuestions(10),
        index: 0,
        correct: 0,
      }

      this.bot.sendMessage(id, "Test boshlandi! 🚀")
      this.bot.sendMessage(id, userSession[id].questions[0].question)
    })

    // testdagi javoblarni olish
    this.bot.on("message", (msg) => {
      const id = msg.chat.id
      const session = userSession[id]

      if (!session || !msg.text || msg.text.startsWith("/")) return

      const userAns = Number(msg.text)
      const current = session.questions[session.index]

      if (userAns === current.answer) {
        session.correct++
      }

      session.index++

      // Yakun
      if (session.index >= session.questions.length) {
        this.bot.sendMessage(id, `Test tugadi! 🎉\nTo‘g‘ri javoblar: ${session.correct} / 10`)
        this.bot.sendMessage(id, "Yana ishlamoqchimisiz? /quiz deb yozing")
        delete userSession[id]
        return
      }

      // Keyingi savol
      this.bot.sendMessage(id, session.questions[session.index].question)
    })
  }
}
