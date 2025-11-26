// src/utils/backup/sendZip.js
import archiver from 'archiver';

export const sendZipBackup = async (res, { content, attempts }, prefix) => {
  const timestamp = new Date().toISOString().slice(0, 19).replace(/:/g, '-');
  res.setHeader('Content-Type', 'application/zip');
  res.setHeader('Content-Disposition', `attachment; filename="${prefix}_BACKUP_${timestamp}.zip"`);

  const archive = archiver('zip', { zlib: { level: 9 } });
  archive.pipe(res);

  archive.append(`Backup generated: ${new Date().toLocaleString()}\nResource: ${prefix}`, { name: 'README.txt' });

  const contentBuffer = await content.xlsx.writeBuffer();
  const attemptsBuffer = await attempts.xlsx.writeBuffer();

  archive.append(contentBuffer, { name: '01_Content.xlsx' });
  archive.append(attemptsBuffer, { name: '02_Attempts_by_Level.xlsx' });

  await archive.finalize();
};