import { NavLink } from 'react-router-dom'
import FBALOGO from './../../assets/minecraft_title.png'
import './Header.css'
import { useAccount } from '../../auth/account-context.js'

function Header() {
    const { session } = useAccount();
    return(
        <>
        <div className='Header'>
        <img src={FBALOGO} alt=""  className='logo'/>
        <nav>
            <NavLink to="/" className={({ isActive }) => isActive ? 'nav-link active' : 'nav-link'}>Home</NavLink>
            <a href="https://modrinth.com/mod/fresh-block-animations"> install </a>
            <NavLink to="/animations" className={({ isActive }) => isActive ? 'nav-link active' : 'nav-link'}>animations</NavLink>
            <NavLink to="/editor" className={({ isActive }) => isActive ? 'nav-link active' : 'nav-link'}>Editor</NavLink>
            <NavLink to="/Help" className={({ isActive }) => isActive ? 'nav-link active' : 'nav-link'}>Help</NavLink>
            <NavLink to="/account" className={({ isActive }) => isActive ? 'nav-link active' : 'nav-link'}>{session ? 'Account' : 'Sign in'}</NavLink>
            {/* <a href="/updates">updates</a> */}  
        </nav>
        </div>

    
        </>
    )
} 

export default Header
