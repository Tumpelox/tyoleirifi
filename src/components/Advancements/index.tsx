import advancementsData from "./advancements/index";
import fi_FI from "./lang/fi_fi.json";
import en_US from "./lang/en_us.json";
import AdvancementIcon from "./Icon";
import React from "react";

function truncate(str: string, maxLength: number, suffix: string = "..."): string {
  if (str.length <= maxLength) {
    return str;
  }

  if (maxLength <= suffix.length) {
    return suffix.slice(0, maxLength);
  }

  return str.slice(0, maxLength - suffix.length).trimEnd() + suffix;
}
const Advancements = async ({
  children,
  className,
  filter = "",
  showOnlyCompleted = false,
  hideTitle = false,
  sortFunction = () => 0,
  advancements,
}: {
  children?: React.ReactNode;
  className: string;
  filter?: string;
  showOnlyCompleted?: boolean;
  hideTitle?: boolean;
  sortFunction?: (a: string, b: string) => number;
  advancements: Record<string, string>;
}) => {
  return (
    <div className={`${className}`}>
      {Object.keys(advancementsData)
        .filter((key) => key.includes(filter))
        .filter((key) => {
          if (showOnlyCompleted) {
            return advancements.hasOwnProperty(key);
          } else {
            return true;
          }
        })
        .sort(sortFunction)
        .map((key, index) => {
          return (
            <div
              className="w-full flex flex-col items-center"
              key={key}
              title={
                hideTitle
                  ? `${
                      (en_US as Record<string, string>)[
                        advancementsData[key].title
                      ]
                    }\n\n${
                      (fi_FI as Record<string, string>)[
                        advancementsData[key].title
                      ]
                    }`
                  : `${
                      (en_US as Record<string, string>)[
                        advancementsData[key].description
                      ]
                    }\n\n${
                      (fi_FI as Record<string, string>)[
                        advancementsData[key].description
                      ]
                    }`
              }
            >
              <AdvancementIcon
                data={advancementsData[key]}
                key={index}
                completed={
                  !showOnlyCompleted && advancements.hasOwnProperty(key)
                }
                className="w-fit"
              />
              {!hideTitle && (
                <>
                  <p className="text-center">
                    {truncate(
                      (en_US as Record<string, string>)[
                        advancementsData[key].title
                      ],
                      30,
                      "...",
                    )}
                  </p>
                  <p className="text-center text-xs">
                    {truncate(
                      (fi_FI as Record<string, string>)[
                        advancementsData[key].title
                      ],
                      30,
                      "...",
                    )}
                  </p>
                </>
              )}
            </div>
          );
        })}
      {children}
    </div>
  );
};

export default Advancements;
