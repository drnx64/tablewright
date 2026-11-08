import { selectRows, selectScalar } from '../sql/database.js';
import { buildCountQuery, buildPageQuery, clampPageIndex } from '../sql/tableQuery.js';
import { appState } from './appState.js';

export function loadRowPage(tab, columns, isReadOnly) {
  const queryOptions = {
    tableName: tab.tableName, isReadOnly, columns, columnFilters: tab.columnFilters,
    searchText: tab.searchText, sort: tab.sort, pageIndex: tab.pageIndex, pageSize: tab.pageSize,
  };
  const countQuery = buildCountQuery(queryOptions);
  tab.totalRowCount = selectScalar(appState.database, countQuery.sql, countQuery.parameters);
  tab.pageIndex = clampPageIndex(tab.pageIndex, tab.totalRowCount, tab.pageSize);
  const pageQuery = buildPageQuery({ ...queryOptions, pageIndex: tab.pageIndex });
  tab.rows = selectRows(appState.database, pageQuery.sql, pageQuery.parameters).rows;
  tab.selectedRowIndex = null;
}
