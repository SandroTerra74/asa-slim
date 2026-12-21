const { KanbanProjection } = require('./kanban/kanban-query');
const { DailyProjection } = require('./daily/daily-query');
const { KiViewerProjection } = require('./ki-viewer/ki-viewer-query');
const { ReportsProjection } = require('./reports/reports-query');
const { WbsProjection } = require('./wbs-query');

class ProjectionQueryService {
  constructor(store) {
    this.projections = {
      kanban: new KanbanProjection(store),
      daily: new DailyProjection(store),
      'ki-viewer': new KiViewerProjection(store),
      reports: new ReportsProjection(store),
      'project-wbs': new WbsProjection(store)
    };
  }

  query(projectionId, input = {}) {
    const projection = this.projections[projectionId];
    if (!projection) throw new Error('PROJECTION_ID_INVALID');
    return projection.query(input);
  }

  refresh(projectionId, input = {}) {
    return { operation: 'READ_ONLY_REFRESH', persisted: false, projection: this.query(projectionId, input) };
  }
}

module.exports = { ProjectionQueryService };
