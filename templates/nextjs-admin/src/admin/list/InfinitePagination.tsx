import { Center } from "@astryxdesign/core/Center";
import { Spinner } from "@astryxdesign/core/Spinner";
import { useEvent, useInfinitePaginationContext, useListContext, useTranslate } from "ra-core";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { loadingPrimaryKey } from "../layout/keys";
import { Offline } from "../layout/Offline";

export interface InfinitePaginationProps {
  className?: string;
  offline?: ReactNode;
  options?: IntersectionObserverInit;
}

const defaultOptions = { threshold: 0 };
const defaultOffline = <Offline />;

/** 목록 끝 표시가 화면에 들어오면 다음 쪽을 읽는다. 읽는 동안 스피너다. */
export function InfinitePagination({
  className,
  offline = defaultOffline,
  options = defaultOptions,
}: InfinitePaginationProps) {
  const { isPaused, isPending } = useListContext();
  const { fetchNextPage, hasNextPage, isFetchingNextPage } = useInfinitePaginationContext();
  const translate = useTranslate();
  if (!fetchNextPage) {
    throw new Error(
      "InfinitePagination must be used inside an InfinitePaginationContext, usually created by <InfiniteList>. You cannot use it as child of a <List> component.",
    );
  }
  const [hasRequestedNextPage, setHasRequestedNextPage] = useState(false);
  // 쿼리가 다시 돌면 요청 표시를 지운다(react-admin은 effect로 한다).
  const [wasPaused, setWasPaused] = useState(isPaused);
  if (wasPaused !== isPaused) {
    setWasPaused(isPaused);
    if (!isPaused) setHasRequestedNextPage(false);
  }
  const observerElem = useRef<HTMLDivElement>(null);
  const handleObserver = useEvent((entries: IntersectionObserverEntry[]) => {
    const [target] = entries;
    if (target?.isIntersecting && hasNextPage && !isFetchingNextPage) {
      setHasRequestedNextPage(true);
      void fetchNextPage();
    }
  });

  useEffect(() => {
    const element = observerElem.current;
    if (!element) return;
    const observer = new IntersectionObserver(handleObserver, options);
    observer.observe(element);
    return () => observer.unobserve(element);
  }, [fetchNextPage, hasNextPage, handleObserver, options, isPending, isFetchingNextPage]);

  if (isPending) return null;
  const showOffline =
    isPaused && hasNextPage && hasRequestedNextPage && offline != null && offline !== false;
  return (
    <Center ref={observerElem} {...(className ? { className } : {})} padding={2}>
      {showOffline ? (
        offline
      ) : isFetchingNextPage && hasNextPage ? (
        <Spinner aria-label={translate(loadingPrimaryKey)} />
      ) : null}
    </Center>
  );
}
