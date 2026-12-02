import './Function.extend.js';

var Resource=Function.extend(Promise, function () {
	var _=this(Resource);
	Resource=_[Resource];

	function Resource(name, url, readyMember) {
		if ('[object Function]'===Object.prototype.toString.call(name)) {
			_['base'].call(this, name);
			return;
		}
		let resolve;
		let reject;
		_['base'].call(this, (done, fail) => {
			resolve=done;
			reject=fail;
		})(function () {
			let $this=_(this);
			$this.m_name=name;
			$this.m_url=url;
			$this.m_readyMember=readyMember;
			$this.m_resolve=resolve;
			$this.m_reject=reject;
		});
	}

	_['protected'].Begin=function (tagName, loadHandler, check, append, sourceUrl) {
		let $this=_(this);
		if ('undefined'===typeof document) {
			$this.Finish(new Error('External resources require a browser environment'));
			return null;
		}
		$this.m_loadHandler=loadHandler;
		$this.m_errorHandler=$this.HandleError.bind($this);
		$this.m_timeoutHandler=$this.HandleTimeout.bind($this);
		if (null===$this.m_timeout) {
			$this.m_timeout=setTimeout($this.m_timeoutHandler, 15e3);
		}
		if (check) {
			$this.m_interval=setInterval(loadHandler, 50);
			loadHandler();
		}
		if ((true===$this.m_finished)||(null!=$this.m_pending)) {
			return null;
		}
		let id=$this.m_name+'-loader';
		$this.m_element=document.getElementById(id);
		if (null!=$this.m_element) {
			$this.Watch();
			return $this.m_element;
		}
		$this.m_element=document.createElement(tagName);
		$this.m_created=true;
		$this.m_element.id=id;
		if ('async' in $this.m_element) {
			$this.m_element.async=true;
		}
		$this.Watch();
		$this.m_element.src=undefined===sourceUrl?$this.m_url:sourceUrl;
		if (append) {
			try {
				(document.head??document.body??document.documentElement).appendChild($this.m_element);
			}
			catch (error) {
				$this.Finish(error);
			}
		}
		return $this.m_element;
	};

	_['protected'].Watch=function () {
		let $this=_(this);
		$this.m_element.addEventListener('load', $this.m_loadHandler);
		$this.m_element.addEventListener('error', $this.m_errorHandler);
	};

	_['protected'].GetResource=function () {
		return _(this);
	};

	_['protected'].HandleError=function () {
		_(this).Finish(new Error('Failed to load external resource'));
	};

	_['protected'].HandleTimeout=function () {
		_(this).Finish(new Error('External resource initialization timed out'));
	};

	_['protected'].Finish=function (error, value) {
		let $this=_(this);
		if (true===$this.m_finished) {
			return;
		}
		$this.m_finished=true;
		clearInterval($this.m_interval);
		clearTimeout($this.m_timeout);
		if (null!==$this.m_objectUrl) {
			URL.revokeObjectURL($this.m_objectUrl);
			$this.m_objectUrl=null;
		}
		if (null!=$this.m_element) {
			$this.m_element.removeEventListener('load', $this.m_loadHandler);
			$this.m_element.removeEventListener('error', $this.m_errorHandler);
		}
		if (null!=error) {
			if ((true===$this.m_created)&&(null!=$this.m_element)) {
				$this.m_element.remove();
			}
			$this.m_reject(error);
		}
		else {
			$this.m_resolve(value);
		}
	};

	_['protected'].m_name=null;
	_['protected'].m_url=null;
	_['protected'].m_readyMember=null;
	_['protected'].m_resolve=null;
	_['protected'].m_reject=null;
	_['protected'].m_element=null;
	_['protected'].m_created=false;
	_['protected'].m_finished=false;
	_['protected'].m_pending=null;
	_['protected'].m_resolved=null;
	_['protected'].m_interval=null;
	_['protected'].m_timeout=null;
	_['protected'].m_loadHandler=null;
	_['protected'].m_errorHandler=null;
	_['protected'].m_timeoutHandler=null;
	_['protected'].m_source=null;
	_['protected'].m_objectUrl=null;

	var Module=Function.extend(Resource, function () {
		var _=this(Module);
		Module=_[Module];

		function Module(name, url, readyMember) {
			if ('[object Function]'===Object.prototype.toString.call(name)) {
				_['base'].apply(this, arguments);
				return;
			}
			_['base'].apply(this, arguments)(function () {
				let $this=_(this);
				let resource=$this.GetResource();
				if (url instanceof Blob) {
					resource.m_source=url;
					$this.Finish(null, null);
					return;
				}
				if (undefined===url) {
					$this.Finish(null, null);
					return;
				}
				this.Start();
			});
		}

		_['public'].GetName=function () {
			return _(this).GetResource().m_name;
		};

		_['public'].GetSource=function () {
			return _(this).GetResource().m_source;
		};

		_['public'].IsLoaded=function () {
			return true===_(this).GetResource().m_created;
		};

		_['public'].Register=function (resource) {
			let instances=_(this).m_instances;
			let index=instances.findIndex((entry) => entry.GetName()===resource.GetName());
			if (index<0) {
				instances.push(resource);
			}
			else {
				instances[index]=resource;
			}
		};

		_['public'].GetInstance=function (name) {
			return _(this).m_instances.find((entry) => entry.GetName()===name);
		};

		_['public'].AddSource=function (name, source) {
			let existing=this.GetInstance(name);
			if (undefined!==existing) {
				return existing;
			}
			let resource=new Module(name, source);
			this.Register(resource);
			return resource;
		};

		_['public'].Remove=function (name) {
			let instances=_(this).m_instances;
			let index=instances.findIndex((entry) => entry.GetName()===name);
			if (0<=index) {
				instances.splice(index, 1);
			}
		};

		_['public'].List=function () {
			return _(this).m_instances.map((entry) => entry.GetName());
		};

		_['public'].Read=async function (name) {
			let resource=this.GetInstance(name);
			if (undefined===resource) {
				throw new Error('Module source not found: '+name);
			}
			return resource.GetSource().text();
		};

		_['public'].Start=async function () {
			let $this=_(this);
			let resource=$this.GetResource();
			resource.m_timeoutHandler=$this.HandleTimeout.bind($this);
			resource.m_timeout=setTimeout(resource.m_timeoutHandler, 15e3);
			try {
				let response=await fetch(resource.m_url);
				if (false===response.ok) {
					throw new Error('Failed to fetch external module: '+resource.m_url+' (HTTP '+response.status+')');
				}
				resource.m_source=new Blob([await response.blob()], {type:'text/javascript'});
				if (true===resource.m_finished) {
					return;
				}
				resource.m_objectUrl=URL.createObjectURL(resource.m_source);
				$this.Begin('script', () => $this.Check(this), true, true, resource.m_objectUrl);
			}
			catch (error) {
				$this.Finish(error);
			}
		};

		_['protected'].Check=async function (instance) {
			let $this=_(this);
			let resource=$this.GetResource();
			if (true===resource.m_finished) {
				return;
			}
			let value=resource.m_resolved??globalThis[resource.m_name];
			if ((null!=value)&&('[object Function]'===Object.prototype.toString.call(value.then))) {
				if (value===resource.m_pending) {
					return;
				}
				resource.m_pending=value;
				try {
					resource.m_resolved=await value;
				}
				catch (error) {
					$this.Finish(error);
					return;
				}
				if (resource.m_pending===value) {
					resource.m_pending=null;
					await $this.Check(instance);
				}
				return;
			}
			if ((null!=value)&&((undefined===resource.m_readyMember)||(null!=value[resource.m_readyMember]))) {
				if (true===resource.m_created) {
					Module.Default.Register(instance);
				}
				$this.Finish(null, value);
			}
		};

		_['protected'].m_instances=null;

		Module.Default=new Module();
		_(Module.Default).m_instances=[];
	});

	var Picture=Function.extend(Resource, function () {
		var _=this(Picture);
		Picture=_[Picture];

		function Picture(name) {
			if ('[object Function]'===Object.prototype.toString.call(name)) {
				_['base'].apply(this, arguments);
				return;
			}
			_['base'].apply(this, arguments)(function () {
				this.Start();
			});
		}

		_['public'].Start=function () {
			let $this=_(this);
			let loadHandler=$this.Complete.bind($this);
			let element=$this.Begin('img', loadHandler, false, false);
			if ((null!=element)&&(true===element.complete)) {
				loadHandler();
			}
		};

		_['protected'].Complete=async function () {
			let $this=_(this);
			let resource=$this.GetResource();
			if (true===resource.m_finished) {
				return;
			}
			try {
				if (undefined!==resource.m_element.decode) {
					await resource.m_element.decode();
				}
				if (0===resource.m_element.naturalWidth) {
					throw new Error('Failed to decode external picture');
				}
			}
			catch (error) {
				$this.Finish(error);
				return;
			}
			$this.Finish(null, resource.m_element);
		};

	});

	Resource.Module=Module;
	Resource.Picture=Picture;
});

export { Resource };
