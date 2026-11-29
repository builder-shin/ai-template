// 화면층(src/admin)이 react-admin 5.15.7에 없는 접근 이름에 쓰는 ra.* 문구(Task 25b). ra-language-english에
// 없어 ra-tiptap처럼 ko·en을 함께 둔다. 영어는 화면층의 기본값(`_`)과 같다.
export const raAdmin = {
  en: {
    ra: {
      action: {
        move_up_with_name: "Move up (%{name})",
        move_down_with_name: "Move down (%{name})",
      },
      configurable: {
        customize_with_name: "Customize (%{name})",
        PageTitle: { title: "Title" },
      },
    },
  },
  ko: {
    ra: {
      action: {
        move_up_with_name: "위로 이동 (%{name})",
        move_down_with_name: "아래로 이동 (%{name})",
      },
      configurable: {
        customize_with_name: "사용자 지정 (%{name})",
        PageTitle: { title: "제목" },
      },
    },
  },
};
