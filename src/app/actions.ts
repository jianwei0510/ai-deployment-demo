"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { TodoPriority, TodoStatus } from "@prisma/client";
import { prisma } from "@/lib/prisma";

const todoSchema = z.object({
  title: z.string().trim().min(1).max(120),
  notes: z.string().trim().max(2000).optional(),
  status: z.enum(TodoStatus),
  priority: z.enum(TodoPriority),
  dueDate: z.string().optional(),
});

function parseDueDate(value?: string) {
  if (!value) {
    return null;
  }

  const date = new Date(`${value}T12:00:00.000Z`);
  return Number.isNaN(date.getTime()) ? null : date;
}

export async function createTodo(formData: FormData) {
  const parsed = todoSchema.parse({
    title: formData.get("title"),
    notes: formData.get("notes") || undefined,
    status: formData.get("status") || TodoStatus.TODO,
    priority: formData.get("priority") || TodoPriority.MEDIUM,
    dueDate: formData.get("dueDate") || undefined,
  });

  const todo = await prisma.todo.create({
    data: {
      title: parsed.title,
      notes: parsed.notes || null,
      status: parsed.status,
      priority: parsed.priority,
      dueDate: parseDueDate(parsed.dueDate),
      completedAt: parsed.status === TodoStatus.DONE ? new Date() : null,
    },
  });

  revalidatePath("/");
  redirect(`/?task=${todo.id}`);
}

export async function updateTodo(formData: FormData) {
  const id = z.string().min(1).parse(formData.get("id"));
  const parsed = todoSchema.parse({
    title: formData.get("title"),
    notes: formData.get("notes") || undefined,
    status: formData.get("status") || TodoStatus.TODO,
    priority: formData.get("priority") || TodoPriority.MEDIUM,
    dueDate: formData.get("dueDate") || undefined,
  });

  await prisma.todo.update({
    where: { id },
    data: {
      title: parsed.title,
      notes: parsed.notes || null,
      status: parsed.status,
      priority: parsed.priority,
      dueDate: parseDueDate(parsed.dueDate),
      completedAt: parsed.status === TodoStatus.DONE ? new Date() : null,
    },
  });

  revalidatePath("/");
  redirect(`/?task=${id}`);
}

export async function toggleTodo(formData: FormData) {
  const id = z.string().min(1).parse(formData.get("id"));
  const currentStatus = z.enum(TodoStatus).parse(formData.get("status"));
  const nextStatus =
    currentStatus === TodoStatus.DONE ? TodoStatus.TODO : TodoStatus.DONE;

  await prisma.todo.update({
    where: { id },
    data: {
      status: nextStatus,
      completedAt: nextStatus === TodoStatus.DONE ? new Date() : null,
    },
  });

  revalidatePath("/");
}

export async function deleteTodo(formData: FormData) {
  const id = z.string().min(1).parse(formData.get("id"));

  await prisma.todo.delete({
    where: { id },
  });

  revalidatePath("/");
  redirect("/");
}
