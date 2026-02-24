import { z } from "zod";

const songItemSchema = z.object({
  song_id: z.string(),
  
  song_url: z.string(),
  image_url: z.string(),
  
  // Metadata for category
  winning_style: z.string(),
  styles: z.array(z.string()),
  description: z.string().optional(),

  start_time: z.coerce.date(),
  duration: z.number(),
}).loose();

// Exported Song type inferred from the transformed data
export const songSchema = z.object({
  id: z.string(),
  audioUrl: z.string(),
  category: z.string(),
  startTime: z.date(),
  duration: z.number(),
});

export type Song = z.infer<typeof songSchema>;

// API returns an array directly
const apiResponseSchema = z.array(songItemSchema);

function resolveCategory(item: z.infer<typeof songItemSchema>): string {
  if (item.winning_style) return item.winning_style;
  if (item.styles?.[0]) return item.styles[0];
  
  // Fallback: extract bold text from markdown description
  if (item.description) {
    const match = item.description.match(/\*\*(.*?)\*\*/);
    if (match?.[1]) return match[1];
  }

  return "Ambient";
}

export function parseSongs(payload: unknown): Song[] {
  const result = apiResponseSchema.safeParse(payload);
  
  if (!result.success) {
    console.error("Failed to parse songs:", result.error);
    return [];
  }

  return result.data
    .map((item, index) => {
      const audioUrl = item.song_url;
      if (!audioUrl) return null;

      return {
        id: item.song_id || String(index),
        audioUrl,
        category: resolveCategory(item),
        startTime: item.start_time,
        duration: item.duration,
      };
    })
    .filter((song) => song !== null) satisfies Song[];
}
