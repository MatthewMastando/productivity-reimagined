"use server";
import { revalidatePath } from "next/cache";
import { getServices } from "@/lib/services";

export async function captureAction(text: string) {
  const { services } = await getServices();
  await services.capture.capture(text);
  revalidatePath("/inbox");
}

export async function processAction(id: string, as: "note" | "task") {
  const { services } = await getServices();
  await services.capture.process(id, as);
  revalidatePath("/", "layout");
}

export async function discardAction(id: string) {
  const { services } = await getServices();
  await services.capture.discard(id);
  revalidatePath("/inbox");
}
