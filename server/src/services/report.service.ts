import type { FilterQuery } from 'mongoose';
import { Report, type IReport } from '../models/index.js';
import { AppError } from '../utils/appError.js';
import { paginate } from '../utils/pagination.js';
import type { CreateReportInput, ListReportsQuery, UpdateReportInput } from '../validators/report.validators.js';

export async function createReport(author: { userId: string; role: 'customer' | 'seller' }, input: CreateReportInput) {
  const report = await Report.create({ ...input, author: author.userId, authorRole: author.role });
  return report.toObject();
}

export async function listMyReports(userId: string, page: number, limit: number) {
  return paginate(Report, { author: userId }, { page, limit });
}

export async function listReports(query: ListReportsQuery) {
  const filter: FilterQuery<IReport> = {};
  if (query.status) filter.status = query.status;
  if (query.authorRole) filter.authorRole = query.authorRole;
  return paginate(Report, filter, {
    page: query.page,
    limit: query.limit,
    populate: { path: 'author', select: 'username email seller.companyName' },
  });
}

export async function updateReport(id: string, adminId: string, input: UpdateReportInput) {
  const resolved = input.status === 'resolved';
  const report = await Report.findByIdAndUpdate(
    id,
    {
      status: input.status,
      adminNote: input.adminNote,
      ...(resolved ? { resolvedAt: new Date(), resolvedBy: adminId } : { $unset: { resolvedAt: 1, resolvedBy: 1 } }),
    },
    { new: true },
  ).lean();
  if (!report) throw AppError.notFound('Report not found');
  return report;
}
