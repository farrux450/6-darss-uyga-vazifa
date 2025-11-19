import { Prop, Schema, SchemaFactory } from "@nestjs/mongoose";
import { HydratedDocument } from "mongoose";

export type BotDocument = HydratedDocument<Bot>

@Schema()
export class Bot {
    @Prop()
    first_name: string

    @Prop()
    chatId: number
}

export const BotSchema = SchemaFactory.createForClass(Bot)