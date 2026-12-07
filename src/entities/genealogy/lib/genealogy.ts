// lodash에서 필요한 함수만 하나씩 가져옵니다.
import sumBy from "lodash-es/sumBy";
import uniqBy from "lodash-es/uniqBy";

import type { Genealogy, GenealogyNode } from "../model/types";

/** 한 사람의 가족 */
export type Relatives = {
  parents: GenealogyNode[];
  spouses: GenealogyNode[];
  children: GenealogyNode[];
  siblings: GenealogyNode[];
};

/** 사람을 구분하는 값. Ark에 화면이 있으면 주소 이름, 없으면 이름을 씁니다. */
const keyOf = (node: GenealogyNode) => node.slug ?? node.name;

/**
 * 같은 사람이 계보 여러 곳에 나와도 한 번만 남기고, 자기 자신은 뺍니다.
 * 마지막 map은 필요한 네 값만 골라 새 객체를 만듭니다. unions(아래로 이어지는 나무 전체)를 떼어 내,
 * 화면으로 넘기는 데이터가 불필요하게 커지지 않게 합니다.
 */
function unique(nodes: GenealogyNode[], self: string) {
  return uniqBy(
    nodes.filter((node) => keyOf(node) !== self),
    keyOf,
  ).map(({ name, nameEn, slug, note }) => ({ name, nameEn, slug, note }));
}

/**
 * 신·인물의 가족(부모, 배우자, 자식, 형제자매)을 찾습니다.
 * 계보 전체에서 그 신이 나오는 모든 자리를 모아 합칩니다. (제우스처럼 여러 번 나오는 신)
 */
export function findRelatives(genealogies: Genealogy[], slug: string): Relatives {
  const parents: GenealogyNode[] = [];
  const spouses: GenealogyNode[] = [];
  const children: GenealogyNode[] = [];
  const siblings: GenealogyNode[] = [];

  /** 한 사람과 그 아래를 모두 훑습니다. 자식마다 자기 자신을 다시 부르는 재귀 함수입니다. */
  const visit = (node: GenealogyNode) => {
    for (const union of node.unions ?? []) {
      // 찾는 사람이 이 혼인의 "주인"인지, "배우자"인지
      const isOwner = node.slug === slug;
      const isPartner = union.partner?.slug === slug;
      // 주인이면 상대가 배우자, 배우자면 주인이 배우자입니다.
      if (isOwner && union.partner) spouses.push(union.partner);
      if (isPartner) spouses.push(node);
      // 어느 쪽이든 이 혼인의 자식은 찾는 사람의 자식입니다.
      if (isOwner || isPartner) children.push(...union.children);
      // 찾는 사람이 이 혼인의 "자식"으로 나오는지
      const self = union.children.find((child) => child.slug === slug);
      if (self) {
        // 그렇다면 주인과 배우자가 부모이고,
        parents.push(node, ...(union.partner ? [union.partner] : []));
        // 같은 혼인의 다른 자식들이 형제자매입니다.
        siblings.push(...union.children.filter((child) => child !== self));
      }
      // 자식들 아래로 계속 내려갑니다.
      union.children.forEach(visit);
    }
  };
  // 모든 계보의 맨 위 사람들부터 훑기 시작합니다.
  genealogies.forEach((genealogy) => genealogy.roots.forEach(visit));

  return {
    parents: unique(parents, slug),
    spouses: unique(spouses, slug),
    children: unique(children, slug),
    siblings: unique(siblings, slug),
  };
}

/**
 * 계보 속 사람 수를 셉니다. 맨 위 사람과 배우자, 자식을 모두 셉니다(같은 사람이 여러 번 나오면 나온 만큼).
 * 한 사람 = 1 + (혼인마다: 배우자가 있으면 1 + 그 자식들의 사람 수). 자식들을 셀 때 자기 자신을 다시 부릅니다.
 */
export const countPeople = (nodes: GenealogyNode[]): number =>
  sumBy(
    nodes,
    (node) =>
      1 +
      sumBy(node.unions ?? [], (union) => (union.partner ? 1 : 0) + countPeople(union.children)),
  );
