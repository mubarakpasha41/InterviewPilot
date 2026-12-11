import { queryOptions } from "@tanstack/react-query";

import { getInterview, listInterviews } from "./interview.functions";

export const interviewsQuery = queryOptions({
  queryKey: ["interviews"],
  queryFn: () => listInterviews(),
});

export const interviewQuery = (id: string) =>
  queryOptions({
    queryKey: ["interviews", id],
    queryFn: () => getInterview({ data: { id } }),
  });
