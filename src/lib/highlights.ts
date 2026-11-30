export type SavedHighlight = {
  id: string;
  topic_id: string;
  section_id: string;
  block_id: string;
  block_text: string;
  selected_text: string;
  start_offset: number;
  end_offset: number;
  created_at: string;
};

/** Dados necessários para salvar um novo destaque. */
export type NewHighlight = Pick<
  SavedHighlight,
  | "topic_id"
  | "section_id"
  | "block_id"
  | "block_text"
  | "selected_text"
  | "start_offset"
  | "end_offset"
>;
