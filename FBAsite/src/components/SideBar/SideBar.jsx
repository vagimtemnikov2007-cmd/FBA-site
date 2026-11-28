import "./SideBar.css";

import { SORT_TYPES } from "../../service/SortAnimations";
import { useAccount } from "../../auth/account-context.js";


function SideBar({
    sortType,
    setSortType,
    searchQuery,
    setSearchQuery,
    setModalType,
}) {

    const { account } = useAccount();

    return (
        <div className="sidebar">

            <input
                className="search-input"
                type="text"
                placeholder="Search..."
                value={searchQuery}
                onChange={(event) =>
                    setSearchQuery(event.target.value)
                }
            />


            <label className="sort-control">
                <span>Sort by</span>
                <select value={sortType} onChange={event => setSortType(event.target.value)}>
                    <option value={SORT_TYPES.POPULAR}>Most Popular</option>
                    <option value={SORT_TYPES.NEWEST}>Most Recent</option>
                    <option value={SORT_TYPES.NAME}>Name</option>
                </select>
            </label>


            {/* PUBLIC BUTTON */}

            <button
                className="add-animation-button"
                onClick={() => setModalType("submit")}
            >
                + ADD YOUR ANIMATION
            </button>


            {account?.admin && (
                <>
                    <button
                        className="add-animation-button"
                        onClick={() => setModalType("admin-add")}
                    >
                        + ADD ANIMATION
                    </button>

                    <button
                        className="add-animation-button"
                        onClick={() => setModalType("submissions")}
                    >
                        New animations
                    </button>
                </>
            )}

        </div>
    );
}


export default SideBar;
