import { useState, type FormEvent } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "../lib/api";
import { istToday } from "../lib/ist";
import { useToast } from "./ui/Toast";
import { Button } from "./ui/Button";
import { Dialog } from "./ui/Dialog";
import { Input, Label } from "./ui/Input";

const EMPTY = {
  emp_code: "",
  name: "",
  email: "",
  department: "",
  shift_start: "09:30",
  shift_end: "18:30",
  joined_on: "",
};

export function AddEmployeeDialog({
  open,
  onClose,
  departments,
}: {
  open: boolean;
  onClose: () => void;
  departments: string[];
}) {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [form, setForm] = useState({ ...EMPTY, joined_on: istToday() });
  const [error, setError] = useState<string | null>(null);

  const set = (key: keyof typeof EMPTY) => (value: string) =>
    setForm((f) => ({ ...f, [key]: value }));

  const createM = useMutation({
    mutationFn: () =>
      api.createEmployee({
        emp_code: form.emp_code.trim().toUpperCase(),
        name: form.name.trim(),
        email: form.email.trim(),
        department: form.department.trim(),
        shift_start: form.shift_start,
        shift_end: form.shift_end,
        joined_on: form.joined_on,
      }),
    onSuccess: (emp) => {
      queryClient.invalidateQueries({ queryKey: ["employees"] });
      toast({
        tone: "success",
        title: "Employee added",
        description: `${emp.emp_code} — ${emp.name} (${emp.department})`,
      });
      setForm({ ...EMPTY, joined_on: istToday() });
      setError(null);
      onClose();
    },
    onError: (err) => setError(err.message),
  });

  function submit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    const code = form.emp_code.trim().toUpperCase();
    if (!/^EMP\d{4,6}$/.test(code)) {
      setError("Employee code must be EMP followed by 4–6 digits (e.g. EMP0008).");
      return;
    }
    if (!form.name.trim()) {
      setError("Name is required.");
      return;
    }
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(form.email.trim())) {
      setError("Enter a valid email address.");
      return;
    }
    if (!form.department.trim()) {
      setError("Department is required.");
      return;
    }
    if (
      !/^([01]\d|2[0-3]):[0-5]\d$/.test(form.shift_start) ||
      !/^([01]\d|2[0-3]):[0-5]\d$/.test(form.shift_end)
    ) {
      setError("Shift times must be in HH:MM (24h) format.");
      return;
    }
    if (form.shift_start === form.shift_end) {
      setError("Shift start and shift end must be different.");
      return;
    }
    if (!form.joined_on) {
      setError("Joining date is required.");
      return;
    }
    createM.mutate();
  }

  return (
    <Dialog
      open={open}
      onClose={onClose}
      title="Add employee"
      description="Creates a new employee via POST /employees"
      size="lg"
    >
      <form onSubmit={submit} className="space-y-4" noValidate>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <Label htmlFor="emp-code" hint="EMP + 4–6 digits">
              Employee code
            </Label>
            <Input
              id="emp-code"
              placeholder="EMP0008"
              value={form.emp_code}
              onChange={(e) => set("emp_code")(e.target.value)}
              autoComplete="off"
            />
          </div>
          <div>
            <Label htmlFor="emp-name">Full name</Label>
            <Input
              id="emp-name"
              placeholder="e.g. Riya Kapoor"
              value={form.name}
              onChange={(e) => set("name")(e.target.value)}
            />
          </div>
          <div>
            <Label htmlFor="emp-email">Email</Label>
            <Input
              id="emp-email"
              type="email"
              placeholder="name@example.com"
              value={form.email}
              onChange={(e) => set("email")(e.target.value)}
            />
          </div>
          <div>
            <Label htmlFor="emp-dept">Department</Label>
            <Input
              id="emp-dept"
              placeholder="e.g. Engineering"
              list="emp-dept-list"
              value={form.department}
              onChange={(e) => set("department")(e.target.value)}
            />
            <datalist id="emp-dept-list">
              {departments.map((d) => (
                <option key={d} value={d} />
              ))}
            </datalist>
          </div>
          <div>
            <Label htmlFor="emp-shift-start">Shift start</Label>
            <Input
              id="emp-shift-start"
              type="time"
              value={form.shift_start}
              onChange={(e) => set("shift_start")(e.target.value)}
            />
          </div>
          <div>
            <Label htmlFor="emp-shift-end" hint="Overnight allowed">
              Shift end
            </Label>
            <Input
              id="emp-shift-end"
              type="time"
              value={form.shift_end}
              onChange={(e) => set("shift_end")(e.target.value)}
            />
          </div>
          <div className="sm:col-span-2">
            <Label htmlFor="emp-joined">Joined on</Label>
            <Input
              id="emp-joined"
              type="date"
              value={form.joined_on}
              onChange={(e) => set("joined_on")(e.target.value)}
            />
          </div>
        </div>

        {error ? (
          <p
            role="alert"
            className="rounded-lg border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs text-rose-300"
          >
            {error}
          </p>
        ) : null}

        <div className="flex items-center justify-end gap-2 pt-1">
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" disabled={createM.isPending}>
            {createM.isPending ? "Creating…" : "Create employee"}
          </Button>
        </div>
      </form>
    </Dialog>
  );
}
