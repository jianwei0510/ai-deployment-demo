import Link from "next/link";
import {
  CalendarDays,
  Check,
  Circle,
  Inbox,
  ListTodo,
  Plus,
  Search,
  Trash2,
} from "lucide-react";
import { TodoPriority, TodoStatus } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { createTodo, deleteTodo, toggleTodo, updateTodo } from "./actions";

export const dynamic = "force-dynamic";

type HomeProps = {
  searchParams?: Promise<{
    task?: string;
    filter?: TodoStatus | "ALL";
  }>;
};

const statusLabels: Record<TodoStatus, string> = {
  TODO: "Todo",
  IN_PROGRESS: "In progress",
  DONE: "Done",
};

const priorityLabels: Record<TodoPriority, string> = {
  LOW: "Low",
  MEDIUM: "Medium",
  HIGH: "High",
};

const priorityClass: Record<TodoPriority, string> = {
  LOW: "border-slate-200 bg-slate-50 text-slate-600",
  MEDIUM: "border-teal-200 bg-teal-50 text-teal-700",
  HIGH: "border-rose-200 bg-rose-50 text-rose-700",
};

function formatDate(date: Date | null) {
  if (!date) {
    return "No date";
  }

  return new Intl.DateTimeFormat("en", {
    month: "short",
    day: "numeric",
  }).format(date);
}

function dateInputValue(date: Date | null) {
  if (!date) {
    return "";
  }

  return date.toISOString().slice(0, 10);
}

export default async function Home({ searchParams }: HomeProps) {
  const params = await searchParams;
  const filter = params?.filter ?? "ALL";

  const todos = await prisma.todo.findMany({
    where: filter === "ALL" ? undefined : { status: filter },
    orderBy: [
      { status: "asc" },
      { priority: "desc" },
      { dueDate: "asc" },
      { createdAt: "desc" },
    ],
  });

  const allCounts = await prisma.todo.groupBy({
    by: ["status"],
    _count: true,
  });

  const totalCount = await prisma.todo.count();
  const counts = Object.fromEntries(
    allCounts.map((item) => [item.status, item._count]),
  ) as Partial<Record<TodoStatus, number>>;

  const selectedTodo =
    todos.find((todo) => todo.id === params?.task) ??
    todos.find((todo) => todo.status !== TodoStatus.DONE) ??
    todos[0];

  const filterItems = [
    { label: "All tasks", value: "ALL", count: totalCount },
    { label: "Todo", value: TodoStatus.TODO, count: counts.TODO ?? 0 },
    {
      label: "In progress",
      value: TodoStatus.IN_PROGRESS,
      count: counts.IN_PROGRESS ?? 0,
    },
    { label: "Done", value: TodoStatus.DONE, count: counts.DONE ?? 0 },
  ];

  return (
    <main className="min-h-screen bg-[#f6f8f8] text-slate-950">
      <div className="mx-auto grid min-h-screen max-w-[1440px] grid-cols-1 lg:grid-cols-[260px_minmax(0,1fr)_380px]">
        <aside className="border-b border-slate-200 bg-white px-5 py-5 lg:border-b-0 lg:border-r">
          <div className="flex items-center gap-3">
            <div className="grid size-9 place-items-center rounded-lg bg-teal-600 text-white">
              <ListTodo size={19} />
            </div>
            <div>
              <p className="text-sm font-semibold leading-none">TodoDesk</p>
              <p className="mt-1 text-xs text-slate-500">PostgreSQL backed</p>
            </div>
          </div>

          <nav className="mt-8 grid gap-1">
            {filterItems.map((item) => (
              <Link
                key={item.value}
                href={item.value === "ALL" ? "/" : `/?filter=${item.value}`}
                className={`flex h-10 items-center justify-between rounded-lg px-3 text-sm transition ${
                  filter === item.value
                    ? "bg-slate-950 text-white"
                    : "text-slate-600 hover:bg-slate-100 hover:text-slate-950"
                }`}
              >
                <span>{item.label}</span>
                <span className="text-xs opacity-70">{item.count}</span>
              </Link>
            ))}
          </nav>
        </aside>

        <section className="min-w-0 px-5 py-5 md:px-8">
          <div className="flex flex-col gap-4 border-b border-slate-200 pb-5 md:flex-row md:items-center md:justify-between">
            <div>
              <h1 className="text-2xl font-semibold tracking-tight">
                Today&apos;s work
              </h1>
              <p className="mt-1 text-sm text-slate-500">
                Plan, prioritize, and close tasks without leaving the keyboard.
              </p>
            </div>
            <div className="flex h-10 w-full items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-500 md:w-72">
              <Search size={16} />
              <span>Filter by project or context</span>
            </div>
          </div>

          <form
            action={createTodo}
            className="mt-6 grid gap-3 rounded-lg border border-slate-200 bg-white p-3 shadow-sm md:grid-cols-[minmax(0,1fr)_140px] xl:grid-cols-[minmax(220px,1fr)_140px_130px_110px]"
          >
            <input
              name="title"
              required
              maxLength={120}
              placeholder="Add a new task"
              className="h-10 rounded-md border border-slate-200 px-3 text-sm outline-none transition placeholder:text-slate-400 focus:border-teal-500 focus:ring-2 focus:ring-teal-100"
            />
            <select
              name="priority"
              defaultValue={TodoPriority.MEDIUM}
              className="h-10 rounded-md border border-slate-200 bg-white px-3 text-sm outline-none focus:border-teal-500 focus:ring-2 focus:ring-teal-100"
            >
              {Object.values(TodoPriority).map((priority) => (
                <option key={priority} value={priority}>
                  {priorityLabels[priority]}
                </option>
              ))}
            </select>
            <input
              name="dueDate"
              type="date"
              className="h-10 rounded-md border border-slate-200 px-3 text-sm outline-none focus:border-teal-500 focus:ring-2 focus:ring-teal-100 md:col-span-1"
            />
            <input type="hidden" name="status" value={TodoStatus.TODO} />
            <button className="inline-flex h-10 items-center justify-center gap-2 rounded-md bg-teal-600 px-4 text-sm font-medium text-white transition hover:bg-teal-700 md:col-span-2 xl:col-span-1">
              <Plus size={16} />
              Add
            </button>
          </form>

          <div className="mt-6 overflow-hidden rounded-lg border border-slate-200 bg-white shadow-sm">
            <div className="grid grid-cols-[44px_minmax(0,1fr)_96px_92px] border-b border-slate-200 bg-slate-50 px-4 py-3 text-xs font-medium uppercase tracking-wide text-slate-500">
              <span />
              <span>Task</span>
              <span>Priority</span>
              <span>Due</span>
            </div>

            {todos.length === 0 ? (
              <div className="grid min-h-72 place-items-center px-6 text-center">
                <div>
                  <div className="mx-auto grid size-12 place-items-center rounded-lg bg-slate-100 text-slate-500">
                    <Inbox size={22} />
                  </div>
                  <h2 className="mt-4 text-base font-semibold">
                    No tasks in this view
                  </h2>
                  <p className="mt-1 max-w-sm text-sm text-slate-500">
                    Add your first todo above, then use the detail panel to keep
                    notes and status current.
                  </p>
                </div>
              </div>
            ) : (
              <div className="divide-y divide-slate-100">
                {todos.map((todo) => (
                  <div
                    key={todo.id}
                    className={`grid grid-cols-[44px_minmax(0,1fr)_96px_92px] items-center px-4 py-3 transition hover:bg-slate-50 ${
                      selectedTodo?.id === todo.id ? "bg-teal-50/60" : ""
                    }`}
                  >
                    <form action={toggleTodo}>
                      <input type="hidden" name="id" value={todo.id} />
                      <input type="hidden" name="status" value={todo.status} />
                      <button
                        className={`grid size-7 place-items-center rounded-md border transition ${
                          todo.status === TodoStatus.DONE
                            ? "border-teal-600 bg-teal-600 text-white"
                            : "border-slate-300 bg-white text-slate-400 hover:border-teal-500"
                        }`}
                        aria-label="Toggle completion"
                      >
                        {todo.status === TodoStatus.DONE ? (
                          <Check size={15} />
                        ) : (
                          <Circle size={14} />
                        )}
                      </button>
                    </form>
                    <Link
                      href={`/?${new URLSearchParams({
                        ...(filter === "ALL" ? {} : { filter }),
                        task: todo.id,
                      })}`}
                      className="min-w-0"
                    >
                      <p
                        className={`truncate text-sm font-medium ${
                          todo.status === TodoStatus.DONE
                            ? "text-slate-400 line-through"
                            : "text-slate-950"
                        }`}
                      >
                        {todo.title}
                      </p>
                      <p className="mt-1 text-xs text-slate-500">
                        {statusLabels[todo.status]}
                      </p>
                    </Link>
                    <Link
                      href={`/?${new URLSearchParams({
                        ...(filter === "ALL" ? {} : { filter }),
                        task: todo.id,
                      })}`}
                      className={`mr-3 rounded-md border px-2 py-1 text-center text-xs font-medium ${priorityClass[todo.priority]}`}
                    >
                      {priorityLabels[todo.priority]}
                    </Link>
                    <Link
                      href={`/?${new URLSearchParams({
                        ...(filter === "ALL" ? {} : { filter }),
                        task: todo.id,
                      })}`}
                      className="flex items-center gap-1.5 text-xs text-slate-500"
                    >
                      <CalendarDays size={13} />
                      {formatDate(todo.dueDate)}
                    </Link>
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>

        <aside className="border-t border-slate-200 bg-white px-5 py-5 lg:border-l lg:border-t-0">
          {selectedTodo ? (
            <div className="flex h-full flex-col">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="text-xs font-medium uppercase tracking-wide text-slate-500">
                    Selected task
                  </p>
                  <h2 className="mt-2 text-lg font-semibold">Task details</h2>
                </div>
                <form action={deleteTodo}>
                  <input type="hidden" name="id" value={selectedTodo.id} />
                  <button
                    className="grid size-9 place-items-center rounded-md border border-slate-200 text-slate-500 transition hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600"
                    aria-label="Delete task"
                  >
                    <Trash2 size={16} />
                  </button>
                </form>
              </div>

              <form
                key={`${selectedTodo.id}-${selectedTodo.status}-${selectedTodo.updatedAt.toISOString()}`}
                action={updateTodo}
                className="flex flex-col"
              >
                <input type="hidden" name="id" value={selectedTodo.id} />

                <label className="mt-6 text-xs font-medium uppercase tracking-wide text-slate-500">
                  Title
                </label>
                <input
                  name="title"
                  required
                  maxLength={120}
                  defaultValue={selectedTodo.title}
                  className="mt-2 h-11 rounded-md border border-slate-200 px-3 text-sm outline-none focus:border-teal-500 focus:ring-2 focus:ring-teal-100"
                />

                <label className="mt-5 text-xs font-medium uppercase tracking-wide text-slate-500">
                  Notes
                </label>
                <textarea
                  name="notes"
                  defaultValue={selectedTodo.notes ?? ""}
                  rows={8}
                  placeholder="Add context, acceptance notes, or links."
                  className="mt-2 resize-none rounded-md border border-slate-200 px-3 py-3 text-sm outline-none focus:border-teal-500 focus:ring-2 focus:ring-teal-100"
                />

                <div className="mt-5 grid grid-cols-2 gap-3">
                  <label className="text-xs font-medium uppercase tracking-wide text-slate-500">
                    Status
                    <select
                      name="status"
                      defaultValue={selectedTodo.status}
                      className="mt-2 h-10 w-full rounded-md border border-slate-200 bg-white px-3 text-sm normal-case tracking-normal text-slate-950 outline-none focus:border-teal-500 focus:ring-2 focus:ring-teal-100"
                    >
                      {Object.values(TodoStatus).map((status) => (
                        <option key={status} value={status}>
                          {statusLabels[status]}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label className="text-xs font-medium uppercase tracking-wide text-slate-500">
                    Priority
                    <select
                      name="priority"
                      defaultValue={selectedTodo.priority}
                      className="mt-2 h-10 w-full rounded-md border border-slate-200 bg-white px-3 text-sm normal-case tracking-normal text-slate-950 outline-none focus:border-teal-500 focus:ring-2 focus:ring-teal-100"
                    >
                      {Object.values(TodoPriority).map((priority) => (
                        <option key={priority} value={priority}>
                          {priorityLabels[priority]}
                        </option>
                      ))}
                    </select>
                  </label>
                </div>

                <label className="mt-5 text-xs font-medium uppercase tracking-wide text-slate-500">
                  Due date
                </label>
                <input
                  name="dueDate"
                  type="date"
                  defaultValue={dateInputValue(selectedTodo.dueDate)}
                  className="mt-2 h-10 rounded-md border border-slate-200 px-3 text-sm outline-none focus:border-teal-500 focus:ring-2 focus:ring-teal-100"
                />

                <button className="mt-6 h-10 rounded-md bg-slate-950 px-4 text-sm font-medium text-white transition hover:bg-slate-800">
                  Save changes
                </button>
              </form>
            </div>
          ) : (
            <div className="grid min-h-80 place-items-center text-center">
              <div>
                <div className="mx-auto grid size-12 place-items-center rounded-lg bg-slate-100 text-slate-500">
                  <Inbox size={22} />
                </div>
                <h2 className="mt-4 text-base font-semibold">
                  Nothing selected
                </h2>
                <p className="mt-1 text-sm text-slate-500">
                  Create a task to open the detail panel.
                </p>
              </div>
            </div>
          )}
        </aside>
      </div>
    </main>
  );
}
