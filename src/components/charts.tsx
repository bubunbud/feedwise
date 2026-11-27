"use client";

import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

export function RatingChart({ data }: { data: { name: string; nilai: number }[] }) {
  if (!data.length) return <p className="text-sm text-[#8aa0b8]">Belum ada rating untuk filter ini.</p>;
  return (
    <div className="h-80 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} layout="vertical" margin={{ left: 16, right: 16 }}>
          <CartesianGrid stroke="#e6eef8" horizontal={false} />
          <XAxis type="number" domain={[0, 5]} tick={{ fontSize: 12, fill: "#5c6b84" }} />
          <YAxis type="category" dataKey="name" width={170} tick={{ fontSize: 12, fill: "#5c6b84" }} />
          <Tooltip />
          <Bar dataKey="nilai" name="Rata-rata" fill="#1e4e9c" radius={[0, 4, 4, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

export function CityChart({ data }: { data: { name: string; jumlah: number }[] }) {
  if (!data.length) return <p className="text-sm text-[#8aa0b8]">Belum ada kota pada filter ini.</p>;
  return (
    <div className="h-80 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} layout="vertical" margin={{ left: 16, right: 16 }}>
          <CartesianGrid stroke="#e6eef8" horizontal={false} />
          <XAxis type="number" allowDecimals={false} tick={{ fontSize: 12, fill: "#5c6b84" }} />
          <YAxis type="category" dataKey="name" width={140} tick={{ fontSize: 12, fill: "#5c6b84" }} />
          <Tooltip />
          <Bar dataKey="jumlah" name="Feedback" fill="#1e4e9c" radius={[0, 4, 4, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

export function CountChart({ data }: { data: { name: string; jumlah: number }[] }) {
  if (!data.length) return <p className="text-sm text-[#8aa0b8]">Belum ada feedback pada periode ini.</p>;
  return (
    <div className="h-64 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data}>
          <CartesianGrid stroke="#e6eef8" vertical={false} />
          <XAxis dataKey="name" tick={{ fontSize: 12, fill: "#5c6b84" }} />
          <YAxis allowDecimals={false} tick={{ fontSize: 12, fill: "#5c6b84" }} />
          <Tooltip />
          <Bar dataKey="jumlah" name="Feedback" fill="#1e4e9c" radius={[4, 4, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
