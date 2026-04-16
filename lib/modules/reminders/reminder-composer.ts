export function buildReminderMessage(params: {
  studentName: string;
  className: string;
  time: string;
  zoomLink: string;
}) {
  return `Assalamualaikum ${params.studentName}

Kelas ${params.className} akan dimulai pukul ${params.time}

Link Zoom:
${params.zoomLink}

Mohon hadir tepat waktu.`;
}