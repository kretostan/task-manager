import {
  type InferSchemaType,
  type Model,
  model,
  models,
  Schema,
} from "mongoose";

const schema = new Schema({
  _id: { type: String, required: true },
  count: { type: Number, required: true },
  expiresAt: { type: Date, required: true, expires: 0 },
});

export const RateLimit =
  (models.RateLimit as Model<InferSchemaType<typeof schema>>) ||
  model("RateLimit", schema);
